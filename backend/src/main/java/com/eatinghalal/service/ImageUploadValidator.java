package com.eatinghalal.service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ImageUploadValidator {
  private static final Set<String> FORMATS = Set.of("jpeg", "jpg", "png", "webp");

  private final long maximumPixels;

  public ImageUploadValidator(
      @Value("${eatinghalal.ocr.maximum-pixels:20000000}") long maximumPixels) {
    this.maximumPixels = maximumPixels;
  }

  public ValidatedImage validate(MultipartFile upload) {
    byte[] bytes;
    try {
      bytes = upload.getBytes();
    } catch (IOException exception) {
      throw badRequest("The image could not be read.");
    }
    if (bytes.length == 0) throw badRequest("Choose a non-empty JPEG, PNG or WebP image.");
    try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
      if (input == null) throw badRequest("Choose a valid JPEG, PNG or WebP image.");
      Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
      if (!readers.hasNext())
        throw badRequest("Choose a valid JPEG, PNG or WebP image. HEIC is not supported.");
      ImageReader reader = readers.next();
      try {
        reader.setInput(input, true, true);
        String format = reader.getFormatName().toLowerCase(Locale.ROOT);
        if (!FORMATS.contains(format))
          throw badRequest("Choose a JPEG, PNG or WebP image. HEIC is not supported.");
        long pixels = Math.multiplyExact((long) reader.getWidth(0), (long) reader.getHeight(0));
        if (pixels > maximumPixels)
          throw badRequest("The image dimensions are too large. Use an image up to 20 megapixels.");
        if (reader.read(0) == null) throw badRequest("The image is corrupted or unsupported.");
        String extension = format.equals("jpeg") ? "jpg" : format;
        return new ValidatedImage(bytes, extension, "image/" + (extension.equals("jpg") ? "jpeg" : extension));
      } finally {
        reader.dispose();
      }
    } catch (ResponseStatusException exception) {
      throw exception;
    } catch (Exception exception) {
      throw badRequest("The image is corrupted or unsupported.");
    }
  }

  private ResponseStatusException badRequest(String message) {
    return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
  }

  public record ValidatedImage(byte[] bytes, String extension, String contentType) {}
}
