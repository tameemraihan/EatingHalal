package com.eatinghalal.service;

import com.eatinghalal.repository.*;
import com.eatinghalal.model.HalalAssessment;
import com.eatinghalal.integration.LanguageModelClient.LanguageModelUnavailableException;
import com.eatinghalal.web.ApiModels.AssessmentView;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class AssessmentService {
  private final AssessmentRepository assessments;
  private final ProductRepository products;
  private final LanguageModelPipeline modelPipeline;
  private final ObjectMapper json;

  public AssessmentService(
      AssessmentRepository assessments,
      ProductRepository products,
      LanguageModelPipeline modelPipeline,
      ObjectMapper json) {
    this.assessments = assessments;
    this.products = products;
    this.modelPipeline = modelPipeline;
    this.json = json;
  }

  @Transactional
  public AssessmentView current(UUID productId) {
    var product =
        products
            .findById(productId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found."));
    var stored = assessments.findFirstByProductIdOrderByVersionDesc(productId);
    if (stored.isPresent()) return AssessmentView.from(stored.get(), json);
    try {
      CanonicalProductData canonical = CanonicalProductData.from(product);
      var result = modelPipeline.assess(canonical);
      HalalAssessment assessment =
          assessments.save(
              new HalalAssessment(
                  product,
                  1,
                  result.verdict(),
                  result.reasoning(),
                  json.writeValueAsString(canonical),
                  LanguageModelPipeline.ASSESSMENT_VERSION,
                  json.writeValueAsString(result)));
      return AssessmentView.from(assessment, json);
    } catch (LanguageModelPipeline.InsufficientEvidenceException exception) {
      throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage());
    } catch (LanguageModelPipeline.InvalidModelOutputException exception) {
      throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, exception.getMessage());
    } catch (LanguageModelUnavailableException exception) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage());
    } catch (JsonProcessingException exception) {
      throw new ResponseStatusException(
          HttpStatus.INTERNAL_SERVER_ERROR, "The assessment evidence could not be recorded.");
    }
  }

  public List<AssessmentView> search(String query) {
    return assessments
        .findTop30ByProductNameContainingIgnoreCaseOrderByAssessedAtDesc(query.trim())
        .stream()
        .map(assessment -> AssessmentView.from(assessment, json))
        .toList();
  }

  public AssessmentView preview(CanonicalProductData canonical, String description) {
    try {
      return AssessmentView.ephemeral(canonical, description, modelPipeline.assess(canonical));
    } catch (LanguageModelPipeline.InsufficientEvidenceException exception) {
      throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage());
    } catch (LanguageModelPipeline.InvalidModelOutputException exception) {
      throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, exception.getMessage());
    } catch (LanguageModelUnavailableException exception) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage());
    }
  }

  public AssessmentView detail(UUID id) {
    return assessments
        .findById(id)
        .map(assessment -> AssessmentView.from(assessment, json))
        .orElseThrow(
            () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assessment not found."));
  }

  @Transactional
  public void deleteStoredAssessment(UUID id) {
    HalalAssessment assessment =
        assessments
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assessment not found."));
    assessments.delete(assessment);
  }
}
