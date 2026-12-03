package com.eatinghalal.web;

import com.eatinghalal.service.PackagingExtractionService;
import com.eatinghalal.service.PhotoProductService;
import com.eatinghalal.web.ApiModels.*;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/photos")
public class PhotoController {
  private final PackagingExtractionService extraction;
  private final PhotoProductService products;

  public PhotoController(PackagingExtractionService extraction, PhotoProductService products) {
    this.extraction = extraction;
    this.products = products;
  }

  @GetMapping
  public Map<String, Object> capabilities() {
    return Map.of(
        "acceptedTypes", List.of("image/jpeg", "image/png", "image/webp"),
        "maximumFileSizeMb", 5,
        "cameraRequired", false);
  }

  @PostMapping
  public PhotoExtractionView upload(@RequestParam("photo") MultipartFile photo) {
    return extraction.extract(photo);
  }

  @PostMapping("/assess")
  public AssessmentView assess(@Valid @RequestBody PhotoConfirmation confirmation) {
    return products.assess(confirmation);
  }

  @PostMapping(path = "/save", consumes = "multipart/form-data")
  public AssessmentView save(
      @RequestParam String productName,
      @RequestParam String description,
      @RequestParam(defaultValue = "") String manufacturer,
      @RequestParam String ingredients,
      @RequestParam(defaultValue = "") String manufacturerAddress,
      @RequestParam(defaultValue = "") String countryOfOrigin,
      @RequestParam MultipartFile frontView,
      @RequestParam MultipartFile packagingView,
      @RequestParam(required = false) MultipartFile extraView) {
    return products.save(
        productName,
        description,
        manufacturer,
        ingredients,
        manufacturerAddress,
        countryOfOrigin,
        frontView,
        packagingView,
        extraView);
  }
}
