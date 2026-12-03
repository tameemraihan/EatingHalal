package com.eatinghalal.integration;

import com.benjaminwan.ocrlibrary.TextBlock;
import io.github.mymonstercat.Model;
import io.github.mymonstercat.ocr.InferenceEngine;
import java.nio.file.*;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "eatinghalal.ocr.enabled", havingValue = "true", matchIfMissing = true)
public class RapidOcrClient implements OcrClient {
  private final Object engineLock = new Object();

  @Override
  public List<TextLine> extract(byte[] image, String extension) {
    Path temporaryImage = null;
    try {
      temporaryImage = Files.createTempFile("eatinghalal-ocr-", "." + extension);
      Files.write(temporaryImage, image, StandardOpenOption.TRUNCATE_EXISTING);
      synchronized (engineLock) {
        var result =
            InferenceEngine.getInstance(Model.ONNX_PPOCR_V4).runOcr(temporaryImage.toString());
        return result.getTextBlocks().stream()
            .map(
                block -> {
                  var points = block.getBoxPoint();
                  int minimumX = points.stream().mapToInt(point -> point.getX()).min().orElse(0);
                  int maximumX = points.stream().mapToInt(point -> point.getX()).max().orElse(0);
                  int minimumY = points.stream().mapToInt(point -> point.getY()).min().orElse(0);
                  int maximumY = points.stream().mapToInt(point -> point.getY()).max().orElse(0);
                  return new TextLine(
                      block.getText().trim(),
                      confidence(block),
                      minimumX,
                      minimumY,
                      maximumX - minimumX,
                      maximumY - minimumY);
                })
            .filter(line -> !line.text().isBlank())
            .toList();
      }
    } catch (Exception | LinkageError exception) {
      throw new OcrUnavailableException("The OCR engine could not process this image.", exception);
    } finally {
      if (temporaryImage != null)
        try {
          Files.deleteIfExists(temporaryImage);
        } catch (Exception ignored) {
        }
    }
  }

  private double confidence(TextBlock block) {
    float[] scores = block.getCharScores();
    if (scores == null || scores.length == 0) return block.getBoxScore();
    double total = 0;
    for (float score : scores) total += score;
    return total / scores.length;
  }

  public static class OcrUnavailableException extends RuntimeException {
    public OcrUnavailableException(String message, Throwable cause) {
      super(message, cause);
    }
  }
}
