package com.eatinghalal.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "product_image")
public class ProductImage {
  @Id public UUID id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "product_id")
  public Product product;

  @Column(nullable = false)
  public String role;

  @Column(name = "content_type", nullable = false)
  public String contentType;

  @Column(nullable = false, columnDefinition = "bytea")
  public byte[] data;

  @Column(name = "created_at", nullable = false)
  public Instant createdAt;

  protected ProductImage() {}

  public ProductImage(Product product, String role, String contentType, byte[] data) {
    this.id = UUID.randomUUID();
    this.product = product;
    this.role = role;
    this.contentType = contentType;
    this.data = data;
    this.createdAt = Instant.now();
  }
}
