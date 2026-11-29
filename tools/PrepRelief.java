import javax.imageio.*; import javax.imageio.stream.*; import java.awt.image.*; import java.io.*;
// Schneidet das Natural-Earth-Graurelief auf 84° N … 60° S zu, normalisiert Land und Meer
// getrennt um 128 (neutral für soft-light) und verkleinert per Flächenmittelung.
public class PrepRelief { public static void main(String[] a) throws Exception {
  Raster r = ImageIO.read(new File(a[0])).getRaster();
  int W = Integer.parseInt(a[2]), H = W * 144 / 360;
  int y0 = (90 - 84) * 30, rows = 144 * 30, w = r.getWidth();
  double LAND_REF = 165, LAND_GAIN = 1.8, SEA_REF = 92, SEA_GAIN = 2.4;
  double[] norm = new double[w * rows];
  for (int y = 0; y < rows; y++) for (int x = 0; x < w; x++) {
    int v = r.getSample(x, y0 + y, 0);
    norm[y * w + x] = v >= 120 ? 128 + (v - LAND_REF) * LAND_GAIN : 128 + (v - SEA_REF) * SEA_GAIN;
  }
  BufferedImage out = new BufferedImage(W, H, BufferedImage.TYPE_BYTE_GRAY);
  WritableRaster o = out.getRaster();
  double sx = (double) w / W, sy = (double) rows / H;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int xa = (int) (x * sx), xb = Math.max(xa + 1, (int) ((x + 1) * sx));
    int ya = (int) (y * sy), yb = Math.max(ya + 1, (int) ((y + 1) * sy));
    double s = 0; int c = 0;
    for (int yy = ya; yy < yb; yy++) for (int xx = xa; xx < xb; xx++) { s += norm[yy * w + xx]; c++; }
    o.setSample(x, y, 0, (int) Math.max(0, Math.min(255, Math.round(s / c))));
  }
  ImageWriter wr = ImageIO.getImageWritersByFormatName("jpeg").next();
  ImageWriteParam p = wr.getDefaultWriteParam(); p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
  p.setCompressionQuality(Float.parseFloat(a[3]));
  try (ImageOutputStream os = ImageIO.createImageOutputStream(new File(a[1]))) { wr.setOutput(os); wr.write(null, new IIOImage(out, null, null), p); }
}}
