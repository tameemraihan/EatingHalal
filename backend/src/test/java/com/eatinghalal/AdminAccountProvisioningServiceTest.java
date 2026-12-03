package com.eatinghalal;

import static org.junit.jupiter.api.Assertions.*;

import com.eatinghalal.model.UserAccount;
import com.eatinghalal.repository.UserAccountRepository;
import com.eatinghalal.service.AdminAccountProvisioningService;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestOcrConfiguration.class)
class AdminAccountProvisioningServiceTest {
  @Autowired AdminAccountProvisioningService provisioning;
  @Autowired UserAccountRepository users;
  @Autowired PasswordEncoder passwords;

  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    registry.add(
        "spring.datasource.url", () -> TestEnvironment.DATABASE.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
    registry.add("eatinghalal.demo", () -> false);
    registry.add("eatinghalal.ocr.enabled", () -> false);
    registry.add("eatinghalal.open-food-facts.enabled", () -> false);
    registry.add("eatinghalal.provision-admin.enabled", () -> true);
    registry.add("eatinghalal.provision-admin.username", () -> "startup-admin");
    registry.add(
        "eatinghalal.provision-admin.password", () -> "startup-admin-secret-123");
  }

  @Test
  void provisionsAnAdministratorDuringOneTimeApplicationStartup() {
    UserAccount account = users.findByUsername("startup-admin").orElseThrow();
    assertEquals("ADMIN", account.role);
    assertTrue(passwords.matches("startup-admin-secret-123", account.passwordHash));
  }

  @Test
  void createsAndThenUpdatesAnAdministratorWithoutStoringPlaintextPasswords() {
    String username = "provision-" + UUID.randomUUID();
    String initialPassword = "initial-secret-123";
    String replacementPassword = "replacement-secret-456";

    var created = provisioning.provision(username, initialPassword);
    UserAccount account = users.findByUsername(username).orElseThrow();
    assertFalse(created.existingAccountUpdated());
    assertEquals("ADMIN", account.role);
    assertNotEquals(initialPassword, account.passwordHash);
    assertTrue(passwords.matches(initialPassword, account.passwordHash));

    account.role = "USER";
    users.save(account);
    var updated = provisioning.provision(username, replacementPassword);
    UserAccount promoted = users.findByUsername(username).orElseThrow();
    assertTrue(updated.existingAccountUpdated());
    assertEquals(account.id, promoted.id);
    assertEquals("ADMIN", promoted.role);
    assertFalse(passwords.matches(initialPassword, promoted.passwordHash));
    assertTrue(passwords.matches(replacementPassword, promoted.passwordHash));
  }

  @Test
  void rejectsUnsafeCredentialShapes() {
    assertThrows(
        IllegalArgumentException.class,
        () -> provisioning.provision("x", "long-enough-password"));
    assertThrows(IllegalArgumentException.class, () -> provisioning.provision("valid-admin", "short"));
    assertThrows(
        IllegalArgumentException.class,
        () -> provisioning.provision("valid-admin", "é".repeat(37)));
  }
}
