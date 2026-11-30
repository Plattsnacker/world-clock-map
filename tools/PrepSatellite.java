import javax.imageio.*; import javax.imageio.stream.*; import java.awt.image.*; import java.io.*;
// Schneidet das NASA-Bild „Blue Marble Next Generation“ (Plattkarte, 90° N … 90° S) auf
// 84° N … 60° S zu und verkleinert es per Flächenmittelung.
// Aufruf: java tools/PrepSatellite.java <quelle.jpg> <ziel.jpg> <breite> <jpeg-qualität>
public class PrepSatellite { public static void main(String[] a) throws Exception {
  BufferedImage src = ImageIO.read(new File(a[0]));
  int w = src.getWidth(), h = src.getHeight();
  int W = Integer.parseInt(a[2]), H = W * 144 / 360;
  double ppd = h / 180.0;                       // Pixel je Grad
  int y0 = (int) Math.round((90 - 84) * ppd), rows = (int) Math.round(144 * ppd);
  Raster r = src.getRaster();
  BufferedImage out = new BufferedImage(W, H, BufferedImage.TYPE_INT_RGB);
  WritableRaster o = out.getRaster();
  double sx = (double) w / W, sy = (double) rows / H;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int xa = (int) (x * sx), xb = Math.max(xa + 1, (int) ((x + 1) * sx));
    int ya = (int) (y * sy), yb = Math.max(ya + 1, (int) ((y + 1) * sy));
    for (int band = 0; band < 3; band++) {
      double s = 0; int c = 0;
      for (int yy = ya; yy < yb; yy++) for (int xx = xa; xx < xb; xx++) { s += r.getSample(xx, y0 + yy, band); c++; }
      o.setSample(x, y, band, (int) Math.round(s / c));
    }
  }
  ImageWriter wr = ImageIO.getImageWritersByFormatName("jpeg").next();
  ImageWriteParam p = wr.getDefaultWriteParam(); p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
  p.setCompressionQuality(Float.parseFloat(a[3]));
  try (ImageOutputStream os = ImageIO.createImageOutputStream(new File(a[1]))) { wr.setOutput(os); wr.write(null, new IIOImage(out, null, null), p); }
}}
