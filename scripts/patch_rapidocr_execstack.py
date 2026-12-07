#!/usr/bin/env python3
"""Clear RapidOCR's executable-stack flag inside a Spring Boot application JAR."""

from __future__ import annotations

import argparse
import io
import os
from pathlib import Path
import struct
import tempfile
import zipfile


ELF_MAGIC = b"\x7fELF"
PT_GNU_STACK = 0x6474E551
PF_X = 0x1
RAPIDOCR_JAR_PREFIX = "BOOT-INF/lib/rapidocr-onnx-linux-x86_64-"
RAPIDOCR_LIBRARY = "lib/libRapidOcr.so"


class PackagingError(RuntimeError):
    """Raised when the expected RapidOCR packaging structure is invalid."""


def executable_stack_flags(elf: bytes) -> tuple[int, int]:
    if len(elf) < 64 or elf[:4] != ELF_MAGIC:
        raise PackagingError("RapidOCR native library is not a valid ELF file")

    elf_class = elf[4]
    byte_order = elf[5]
    if byte_order == 1:
        endian = "<"
    elif byte_order == 2:
        endian = ">"
    else:
        raise PackagingError("RapidOCR ELF file has an unsupported byte order")

    if elf_class == 2:
        program_offset = struct.unpack_from(endian + "Q", elf, 32)[0]
        entry_size = struct.unpack_from(endian + "H", elf, 54)[0]
        entry_count = struct.unpack_from(endian + "H", elf, 56)[0]
        flags_offset = 4
    elif elf_class == 1:
        program_offset = struct.unpack_from(endian + "I", elf, 28)[0]
        entry_size = struct.unpack_from(endian + "H", elf, 42)[0]
        entry_count = struct.unpack_from(endian + "H", elf, 44)[0]
        flags_offset = 24
    else:
        raise PackagingError("RapidOCR ELF file has an unsupported class")

    stack_headers: list[tuple[int, int]] = []
    for index in range(entry_count):
        entry_offset = program_offset + index * entry_size
        if entry_offset + entry_size > len(elf):
            raise PackagingError("RapidOCR ELF program headers are truncated")
        program_type = struct.unpack_from(endian + "I", elf, entry_offset)[0]
        if program_type == PT_GNU_STACK:
            flag_position = entry_offset + flags_offset
            flags = struct.unpack_from(endian + "I", elf, flag_position)[0]
            stack_headers.append((flag_position, flags))

    if len(stack_headers) != 1:
        raise PackagingError(
            f"Expected one PT_GNU_STACK header, found {len(stack_headers)}"
        )
    return stack_headers[0]


def clear_executable_stack(elf: bytes) -> tuple[bytes, bool]:
    flag_position, flags = executable_stack_flags(elf)
    if flags & PF_X == 0:
        return elf, False

    byte_order = "<" if elf[5] == 1 else ">"
    patched = bytearray(elf)
    struct.pack_into(byte_order + "I", patched, flag_position, flags & ~PF_X)
    return bytes(patched), True


def rewrite_zip(archive: bytes, replacements: dict[str, bytes]) -> bytes:
    source_buffer = io.BytesIO(archive)
    output_buffer = io.BytesIO()
    with zipfile.ZipFile(source_buffer, "r") as source, zipfile.ZipFile(
        output_buffer, "w"
    ) as output:
        output.comment = source.comment
        names = set(source.namelist())
        missing = set(replacements) - names
        if missing:
            raise PackagingError(
                "Missing archive entries: " + ", ".join(sorted(missing))
            )
        for entry in source.infolist():
            contents = replacements.get(entry.filename, source.read(entry.filename))
            output.writestr(entry, contents)
    return output_buffer.getvalue()


def rapidocr_entries(application_jar: Path) -> tuple[str, bytes, bytes]:
    try:
        with zipfile.ZipFile(application_jar, "r") as application:
            candidates = [
                name
                for name in application.namelist()
                if name.startswith(RAPIDOCR_JAR_PREFIX) and name.endswith(".jar")
            ]
            if len(candidates) != 1:
                raise PackagingError(
                    "Expected one Linux RapidOCR dependency, found "
                    f"{len(candidates)}"
                )
            dependency_name = candidates[0]
            dependency = application.read(dependency_name)
        with zipfile.ZipFile(io.BytesIO(dependency), "r") as rapidocr:
            native_library = rapidocr.read(RAPIDOCR_LIBRARY)
        return dependency_name, dependency, native_library
    except (OSError, zipfile.BadZipFile, KeyError) as exception:
        raise PackagingError(f"Cannot inspect {application_jar}: {exception}") from exception


def patch_application_jar(application_jar: Path) -> bool:
    dependency_name, dependency, native_library = rapidocr_entries(application_jar)
    patched_library, changed = clear_executable_stack(native_library)
    if not changed:
        return False

    patched_dependency = rewrite_zip(
        dependency, {RAPIDOCR_LIBRARY: patched_library}
    )
    original_mode = application_jar.stat().st_mode
    with application_jar.open("rb") as source:
        patched_application = rewrite_zip(
            source.read(), {dependency_name: patched_dependency}
        )

    temporary_name: str | None = None
    try:
        with tempfile.NamedTemporaryFile(
            dir=application_jar.parent,
            prefix=application_jar.name + ".",
            suffix=".tmp",
            delete=False,
        ) as temporary:
            temporary_name = temporary.name
            temporary.write(patched_application)
            temporary.flush()
            os.fsync(temporary.fileno())
        os.chmod(temporary_name, original_mode)
        os.replace(temporary_name, application_jar)
        temporary_name = None
    finally:
        if temporary_name is not None:
            Path(temporary_name).unlink(missing_ok=True)
    return True


def check_application_jar(application_jar: Path) -> None:
    _, _, native_library = rapidocr_entries(application_jar)
    _, flags = executable_stack_flags(native_library)
    if flags & PF_X:
        raise PackagingError(
            "RapidOCR native library still requires an executable stack"
        )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("application_jar", type=Path)
    arguments = parser.parse_args()

    try:
        if arguments.check:
            check_application_jar(arguments.application_jar)
            print("RapidOCR executable-stack requirement is cleared.")
        else:
            changed = patch_application_jar(arguments.application_jar)
            print(
                "Cleared RapidOCR executable-stack requirement."
                if changed
                else "RapidOCR executable-stack requirement was already cleared."
            )
        return 0
    except PackagingError as exception:
        parser.exit(1, f"error: {exception}\n")


if __name__ == "__main__":
    raise SystemExit(main())
