package com.eatinghalal;

import static org.junit.jupiter.api.Assertions.*;

import com.eatinghalal.integration.RapidOcrClient;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Locale;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;

class RapidOcrClientTest {
  @Test
  void extractsPackagingTextWithTheBundledCpuModel() throws Exception {
    BufferedImage image = new BufferedImage(1800, 600, BufferedImage.TYPE_INT_RGB);
    Graphics2D graphics = image.createGraphics();
    graphics.setColor(Color.WHITE);
    graphics.fillRect(0, 0, image.getWidth(), image.getHeight());
    graphics.setColor(Color.BLACK);
    graphics.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 64));
    graphics.drawString("INGREDIENTS: OATS SUGAR SALT", 70, 190);
    graphics.drawString("MANUFACTURER: EXAMPLE FOODS", 70, 340);
    graphics.dispose();
    ByteArrayOutputStream output = new ByteArrayOutputStream();
    ImageIO.write(image, "png", output);

    String text =
        new RapidOcrClient().extract(output.toByteArray(), "png").stream()
            .map(line -> line.text().toLowerCase(Locale.ROOT))
            .reduce("", (left, right) -> left + " " + right);

    assertTrue(text.contains("ingredient"), text);
    assertTrue(text.contains("manufacturer"), text);
  }
}
