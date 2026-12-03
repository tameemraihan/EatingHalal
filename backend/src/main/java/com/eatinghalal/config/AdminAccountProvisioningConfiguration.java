package com.eatinghalal.config;

import com.eatinghalal.service.AdminAccountProvisioningService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(name = "eatinghalal.provision-admin.enabled", havingValue = "true")
public class AdminAccountProvisioningConfiguration {
  private static final Logger LOGGER =
      LoggerFactory.getLogger(AdminAccountProvisioningConfiguration.class);

  @Bean
  ApplicationRunner provisionAdminAccount(
      AdminAccountProvisioningService provisioning,
      @Value("${eatinghalal.provision-admin.username:}") String username,
      @Value("${eatinghalal.provision-admin.password:}") String password) {
    return args -> {
      var result = provisioning.provision(username, password);
      LOGGER.info(
          result.existingAccountUpdated()
              ? "Updated administrator account '{}'."
              : "Created administrator account '{}'.",
          result.username());
    };
  }
}
