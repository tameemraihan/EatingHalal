package com.eatinghalal.service;

import com.eatinghalal.model.UserAccount;
import com.eatinghalal.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminAccountProvisioningService {
  private final UserAccountRepository users;
  private final PasswordEncoder passwords;

  public AdminAccountProvisioningService(
      UserAccountRepository users, PasswordEncoder passwords) {
    this.users = users;
    this.passwords = passwords;
  }

  @Transactional
  public Result provision(String suppliedUsername, String suppliedPassword) {
    String username = suppliedUsername == null ? "" : suppliedUsername.trim();
    String password = suppliedPassword == null ? "" : suppliedPassword;
    if (!username.matches("[A-Za-z0-9._-]{3,100}"))
      throw new IllegalArgumentException(
          "Admin username must be 3-100 letters, numbers, dots, underscores or hyphens.");
    int passwordBytes = password.getBytes(StandardCharsets.UTF_8).length;
    if (password.length() < 12 || passwordBytes > 72)
      throw new IllegalArgumentException(
          "Admin password must be at least 12 characters and at most 72 UTF-8 bytes.");

    var existing = users.findByUsername(username);
    UserAccount account =
        existing.orElseGet(() -> new UserAccount(username, passwords.encode(password), "ADMIN"));
    if (existing.isPresent()) {
      account.passwordHash = passwords.encode(password);
      account.role = "ADMIN";
    }
    users.save(account);
    return new Result(username, existing.isPresent());
  }

  public record Result(String username, boolean existingAccountUpdated) {}
}
