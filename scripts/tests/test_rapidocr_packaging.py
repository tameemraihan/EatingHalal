import io
from pathlib import Path
import struct
import sys
import tempfile
import unittest
import zipfile


sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from patch_rapidocr_execstack import (  # noqa: E402
    PackagingError,
    check_application_jar,
    clear_executable_stack,
    executable_stack_flags,
    patch_application_jar,
)


def executable_stack_elf() -> bytes:
    elf = bytearray(64 + 56)
    elf[:16] = bytes.fromhex("7f454c46020101") + bytes(9)
    struct.pack_into("<Q", elf, 32, 64)
    struct.pack_into("<H", elf, 54, 56)
    struct.pack_into("<H", elf, 56, 1)
    struct.pack_into("<I", elf, 64, 0x6474E551)
    struct.pack_into("<I", elf, 68, 0x7)
    return bytes(elf)


def archive(entries: dict[str, bytes], stored: set[str] | None = None) -> bytes:
    output = io.BytesIO()
    stored = stored or set()
    with zipfile.ZipFile(output, "w") as zipped:
        for name, contents in entries.items():
            compression = zipfile.ZIP_STORED if name in stored else zipfile.ZIP_DEFLATED
            zipped.writestr(name, contents, compress_type=compression)
    return output.getvalue()


class RapidOcrPackagingTest(unittest.TestCase):
    def test_clears_only_the_executable_stack_flag(self):
        original = executable_stack_elf()
        patched, changed = clear_executable_stack(original)

        self.assertTrue(changed)
        self.assertEqual(0x7, executable_stack_flags(original)[1])
        self.assertEqual(0x6, executable_stack_flags(patched)[1])

    def test_patches_nested_linux_dependency_and_is_idempotent(self):
        dependency_name = (
            "BOOT-INF/lib/rapidocr-onnx-linux-x86_64-1.2.2.jar"
        )
        dependency = archive(
            {
                "lib/libRapidOcr.so": executable_stack_elf(),
                "META-INF/example": b"unchanged",
            }
        )
        application = archive(
            {dependency_name: dependency, "BOOT-INF/classes/example": b"unchanged"},
            stored={dependency_name},
        )

        with tempfile.TemporaryDirectory() as directory:
            application_jar = Path(directory) / "application.jar"
            application_jar.write_bytes(application)

            self.assertTrue(patch_application_jar(application_jar))
            self.assertFalse(patch_application_jar(application_jar))

            with zipfile.ZipFile(application_jar) as outer:
                self.assertEqual(
                    zipfile.ZIP_STORED, outer.getinfo(dependency_name).compress_type
                )
                with zipfile.ZipFile(io.BytesIO(outer.read(dependency_name))) as inner:
                    native_library = inner.read("lib/libRapidOcr.so")
                    self.assertEqual(0x6, executable_stack_flags(native_library)[1])
                    self.assertEqual(b"unchanged", inner.read("META-INF/example"))

    def test_rejects_application_without_linux_dependency(self):
        with tempfile.TemporaryDirectory() as directory:
            application_jar = Path(directory) / "application.jar"
            application_jar.write_bytes(archive({"example": b"value"}))

            with self.assertRaises(PackagingError):
                patch_application_jar(application_jar)

    def test_check_rejects_an_executable_stack_requirement(self):
        dependency_name = (
            "BOOT-INF/lib/rapidocr-onnx-linux-x86_64-1.2.2.jar"
        )
        dependency = archive({"lib/libRapidOcr.so": executable_stack_elf()})

        with tempfile.TemporaryDirectory() as directory:
            application_jar = Path(directory) / "application.jar"
            application_jar.write_bytes(archive({dependency_name: dependency}))

            with self.assertRaises(PackagingError):
                check_application_jar(application_jar)

    def test_rejects_an_invalid_native_library(self):
        dependency_name = (
            "BOOT-INF/lib/rapidocr-onnx-linux-x86_64-1.2.2.jar"
        )
        dependency = archive({"lib/libRapidOcr.so": b"not an ELF file"})

        with tempfile.TemporaryDirectory() as directory:
            application_jar = Path(directory) / "application.jar"
            application_jar.write_bytes(archive({dependency_name: dependency}))

            with self.assertRaises(PackagingError):
                patch_application_jar(application_jar)

if __name__ == "__main__":
    unittest.main()
