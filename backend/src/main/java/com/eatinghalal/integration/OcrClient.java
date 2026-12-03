package com.eatinghalal.integration;

import java.util.List;

public interface OcrClient {
  record TextLine(
      String text, double confidence, int x, int y, int width, int height) {
    public TextLine(String text, double confidence) {
      this(text, confidence, 0, 0, 0, 0);
    }
  }

  List<TextLine> extract(byte[] image, String extension);
}
