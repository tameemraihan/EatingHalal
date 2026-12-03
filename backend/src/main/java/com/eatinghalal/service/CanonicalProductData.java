package com.eatinghalal.service;

import com.eatinghalal.model.Product;

public record CanonicalProductData(
    String productName,
    String manufacturer,
    String manufacturerAddress,
    String countryOfOrigin,
    String ingredients,
    String certifications,
    String source) {
  public static CanonicalProductData from(Product product) {
    return new CanonicalProductData(
        product.name,
        product.brand,
        product.manufacturerAddress,
        product.countryOfOrigin,
        product.ingredients,
        product.labels,
        product.source);
  }

  public boolean hasReliableIngredients() {
    return ingredients != null
        && !ingredients.isBlank()
        && !ingredients.toLowerCase(java.util.Locale.ROOT).startsWith("synthetic");
  }
}
