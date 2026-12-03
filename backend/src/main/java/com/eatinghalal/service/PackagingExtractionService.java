package com.eatinghalal.service;

import com.eatinghalal.integration.OcrClient;
import com.eatinghalal.integration.OcrClient.TextLine;
import com.eatinghalal.integration.RapidOcrClient.OcrUnavailableException;
import com.eatinghalal.integration.LanguageModelClient.LanguageModelUnavailableException;
import com.eatinghalal.web.ApiModels.PhotoExtractionView;
import java.util.List;
import com.eatinghalal.service.ImageUploadValidator.ValidatedImage;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PackagingExtractionService {
  private final OcrClient ocr;
  private final LanguageModelPipeline modelPipeline;
  private final ImageUploadValidator images;

  public PackagingExtractionService(
      OcrClient ocr,
      LanguageModelPipeline modelPipeline,
      ImageUploadValidator images) {
    this.ocr = ocr;
    this.modelPipeline = modelPipeline;
    this.images = images;
  }

  public PhotoExtractionView extract(MultipartFile upload) {
    ValidatedImage image = images.validate(upload);
    List<TextLine> lines;
    try {
      lines = ocr.extract(image.bytes(), image.extension());
    } catch (OcrUnavailableException exception) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage());
    }
    if (lines.isEmpty() || averageConfidence(lines) < 0.35)
      throw new ResponseStatusException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "The photo cannot be read reliably. Choose a clearer or closer packaging image.");
    try {
      return modelPipeline.structure(lines);
    } catch (LanguageModelUnavailableException exception) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage());
    } catch (LanguageModelPipeline.InvalidModelOutputException exception) {
      throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, exception.getMessage());
    }
  }

  private double averageConfidence(List<TextLine> lines) {
    return lines.stream().mapToDouble(TextLine::confidence).average().orElse(0);
  }

}
