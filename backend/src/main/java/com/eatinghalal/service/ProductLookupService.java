package com.eatinghalal.service;

import com.eatinghalal.integration.ProductDataClient;
import com.eatinghalal.model.Product;
import com.eatinghalal.repository.ProductRepository;
import com.eatinghalal.web.ApiModels.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProductLookupService {
  private final ProductRepository products;
  private final ProductDataClient external;

  public ProductLookupService(ProductRepository products, ProductDataClient external) {
    this.products = products;
    this.external = external;
  }

  @Transactional
  public SearchResult search(String query) {
    if (query == null || query.isBlank())
      return new SearchResult(List.of(), false, "Enter a product name to search.");
    String normalized = query.trim();
    if (normalized.length() > 100)
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Search must be at most 100 characters.");
    List<Product> local = products.findTop30ByNameContainingIgnoreCaseOrderByNameAsc(normalized);
    ProductDataClient.LookupResult lookup = external.search(normalized);
    Map<UUID, ProductView> combined = new LinkedHashMap<>();
    local.forEach(product -> combined.put(product.id, ProductView.from(product)));
    for (ProductDataClient.SourceProduct source : lookup.products()) {
      Product product = importProduct(source);
      combined.putIfAbsent(product.id, ProductView.from(product));
    }
    return new SearchResult(
        new ArrayList<>(combined.values()), combined.isEmpty(), lookup.message());
  }

  private Product importProduct(ProductDataClient.SourceProduct source) {
    Optional<Product> existing = products.findByBarcode(source.barcode());
    if (existing.isPresent()) {
      Product product = existing.get();
      if (!source.imageUrl().isBlank() && !source.imageUrl().equals(product.imageUrl)) {
        product.imageUrl = source.imageUrl();
        return products.save(product);
      }
      return product;
    }
    Product product =
        new Product(
            source.name(),
            source.brand(),
            source.packageDescription(),
            source.ingredients(),
            source.labels(),
            "Open Food Facts",
            source.sourceUrl(),
            source.barcode());
    product.imageUrl = source.imageUrl();
    return products.save(product);
  }
}
