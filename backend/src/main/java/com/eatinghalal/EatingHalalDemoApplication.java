package com.eatinghalal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

@SpringBootApplication
public class EatingHalalDemoApplication {
  public static void main(String[] args) {
    ConfigurableApplicationContext context =
        SpringApplication.run(EatingHalalDemoApplication.class, args);
    if (context
        .getEnvironment()
        .getProperty("eatinghalal.provision-admin.enabled", Boolean.class, false)) context.close();
  }
}
