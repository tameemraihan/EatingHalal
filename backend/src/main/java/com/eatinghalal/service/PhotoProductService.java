package com.eatinghalal.service;

import com.eatinghalal.model.Product;
import com.eatinghalal.model.ProductImage;
import com.eatinghalal.repository.ProductImageRepository;
import com.eatinghalal.repository.ProductRepository;
import com.eatinghalal.service.ImageUploadValidator.ValidatedImage;
import com.eatinghalal.web.ApiModels.AssessmentView;
import com.eatinghalal.web.ApiModels.PhotoConfirmation;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PhotoProductService {
  private final ProductRepository products;
  private final ProductImageRepository productImages;
  private final AssessmentService assessments;
  private final ImageUploadValidator images;

  public PhotoProductService(
      ProductRepository products,
      ProductImageRepository productImages,
      AssessmentService assessments,
      ImageUploadValidator images) {
    this.products = products;
    this.productImages = productImages;
    this.assessments = assessments;
    this.images = images;
  }

  public AssessmentView assess(PhotoConfirmation confirmation) {
    CanonicalProductData canonical =
        new CanonicalProductData(
            clean(confirmation.productName()),
            clean(confirmation.manufacturer()),
            clean(confirmation.manufacturerAddress()),
            clean(confirmation.countryOfOrigin()),
            confirmation.ingredients().trim(),
            "",
            "Uploaded packaging image (not saved)");
    return assessments.preview(canonical, "");
  }

  @Transactional
  public AssessmentView save(
      String productName,
      String description,
      String manufacturer,
      String ingredients,
      String manufacturerAddress,
      String countryOfOrigin,
      MultipartFile frontView,
      MultipartFile packagingView,
      MultipartFile extraView) {
    String name = required(productName, "Product name", 300);
    String packageDescription = required(description, "Product description", 300);
    String reviewedIngredients = required(ingredients, "Ingredients", 10000);
    String cleanManufacturer = optional(manufacturer, "Manufacturer", 300);
    String cleanAddress = optional(manufacturerAddress, "Manufacturer address", 500);
    String cleanCountry = optional(countryOfOrigin, "Country of origin", 100);

    ValidatedImage front = requiredImage(frontView, "A product front-view image is required.");
    ValidatedImage packaging =
        requiredImage(packagingView, "A packaging-information image is required.");
    ValidatedImage extra =
        extraView == null || extraView.isEmpty() ? null : images.validate(extraView);

    Product product =
        new Product(
            name,
            cleanManufacturer,
            packageDescription,
            reviewedIngredients,
            "",
            "User-saved packaging submission",
            "",
            null,
            cleanAddress,
            cleanCountry);
    product.imageUrl = "/api/products/" + product.id + "/images/front";
    products.save(product);
    List<ProductImage> savedImages = new ArrayList<>();
    savedImages.add(image(product, "FRONT", front));
    savedImages.add(image(product, "PACKAGING", packaging));
    if (extra != null) savedImages.add(image(product, "EXTRA", extra));
    productImages.saveAll(savedImages);
    return assessments.current(product.id);
  }

  private ProductImage image(Product product, String role, ValidatedImage image) {
    return new ProductImage(product, role, image.contentType(), image.bytes());
  }

  private ValidatedImage requiredImage(MultipartFile upload, String message) {
    if (upload == null || upload.isEmpty())
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    return images.validate(upload);
  }

  private String required(String value, String label, int maximumLength) {
    String cleaned = clean(value);
    if (cleaned.isBlank())
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " is required.");
    if (cleaned.length() > maximumLength)
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, label + " exceeds " + maximumLength + " characters.");
    return cleaned;
  }

  private String optional(String value, String label, int maximumLength) {
    String cleaned = clean(value);
    if (cleaned.length() > maximumLength)
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, label + " exceeds " + maximumLength + " characters.");
    return cleaned;
  }

  private String clean(String value) {
    return value == null ? "" : value.trim();
  }
}
