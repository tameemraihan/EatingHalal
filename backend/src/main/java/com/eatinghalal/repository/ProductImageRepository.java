package com.eatinghalal.repository;

import com.eatinghalal.model.ProductImage;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {
  long countByProductId(UUID productId);

  Optional<ProductImage> findByProductIdAndRole(UUID productId, String role);

  List<ProductImage> findAllByProductIdOrderByCreatedAtAsc(UUID productId);
}
