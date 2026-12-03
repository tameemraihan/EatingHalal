package com.eatinghalal;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;

public final class TestEnvironment {
  public static final EmbeddedPostgres DATABASE;

  static {
    try {
      DATABASE = EmbeddedPostgres.builder().setPort(0).start();
      Runtime.getRuntime()
          .addShutdownHook(
              new Thread(
                  () -> {
                    try {
                      DATABASE.close();
                    } catch (Exception ignored) {
                    }
                  }));
    } catch (Exception e) {
      throw new ExceptionInInitializerError(e);
    }
  }

  private TestEnvironment() {}
}
