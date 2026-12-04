package com.eatinghalal.web;

import com.eatinghalal.service.*;
import com.eatinghalal.repository.ProductImageRepository;
import com.eatinghalal.web.ApiModels.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/products")
public class ProductController {
  private final ProductLookupService lookup;
  private final AssessmentService assessments;
  private final ProductImageRepository productImages;

  public ProductController(
      ProductLookupService lookup,
      AssessmentService assessments,
      ProductImageRepository productImages) {
    this.lookup = lookup;
    this.assessments = assessments;
    this.productImages = productImages;
  }

  @GetMapping
  public SearchResult search(@RequestParam(defaultValue = "") String query) {
    return lookup.search(query);
  }

  @GetMapping("/{id}/assessment")
  public AssessmentView assessment(@PathVariable UUID id) {
    return assessments.current(id);
  }

  @GetMapping("/{id}/images")
  public List<ProductImageView> images(@PathVariable UUID id) {
    return productImages.findAllByProductIdOrderByCreatedAtAsc(id).stream()
        .map(
            image ->
                new ProductImageView(
                    image.role,
                    "/api/products/"
                        + id
                        + "/images/"
                        + image.role.toLowerCase(Locale.ROOT)))
        .toList();
  }

  @GetMapping("/{id}/images/{role}")
  public ResponseEntity<byte[]> image(@PathVariable UUID id, @PathVariable String role) {
    var image =
        productImages
            .findByProductIdAndRole(id, role.toUpperCase(Locale.ROOT))
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product image not found."));
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(image.contentType))
        .body(image.data);
  }
}
