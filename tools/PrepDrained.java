import javax.imageio.*; import javax.imageio.stream.*; import java.awt.image.*; import java.io.*;
// Erzeugt aus einem ETOPO1-Höhenraster (ESRI-ASCII, 84° N … 60° S, nördlichste Zeile zuerst)
// die beiden Bilder des Kartenstils „Ohne Wasser“:
//   Höhenbild: Grau 0 = −11 000 m, 128 = Meeresspiegel (linear darunter), 255 = 8 800 m
//              (Wurzel darüber, damit Tiefland und Mittelgebirge unterscheidbar bleiben).
//   Schummerung: Licht aus Nordwest, 45° hoch; ebene Flächen = Grau 128 (neutral für hard-light).
// Quelle (ETOPO1 Ice Surface, jede 4. Zeile und Spalte = 1/15°), über ERDDAP der NOAA:
//   https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.esriAscii?altitude%5B(-60):4:(84)%5D%5B(-180):4:(180)%5D
// Aufruf: java tools/PrepDrained.java etopo.asc data/drained-height.jpg data/drained-shade.jpg 4000 0.8
public class PrepDrained { public static void main(String[] a) throws Exception {
  int W = Integer.parseInt(a[3]), H = W * 144 / 360;
  float q = Float.parseFloat(a[4]);

  // ESRI-ASCII lesen (Kopf: ncols, nrows, xllcenter, yllcenter, cellsize, nodata_value)
  int cols = 0, rows = 0;
  short[] src;
  try (BufferedReader r = new BufferedReader(new FileReader(a[0]), 1 << 20)) {
    for (int i = 0; i < 6; i++) {
      String[] kv = r.readLine().trim().split("\\s+");
      if (kv[0].equalsIgnoreCase("ncols")) cols = Integer.parseInt(kv[1]);
      if (kv[0].equalsIgnoreCase("nrows")) rows = Integer.parseInt(kv[1]);
    }
    src = new short[cols * rows];
    StreamTokenizer t = new StreamTokenizer(r);
    t.resetSyntax(); t.wordChars('-', '-'); t.wordChars('0', '9'); t.whitespaceChars(0, ' ');
    for (int i = 0; i < src.length; i++) { t.nextToken(); src[i] = Short.parseShort(t.sval); }
  }
  // Die letzte Spalte (180°) wiederholt die erste (−180°).
  int w = cols - 1;

  // Flächenmittelung auf W × H (Höhe in Metern)
  double[] h = new double[W * H];
  double sx = (double) w / W, sy = (double) rows / H;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int xa = (int) (x * sx), xb = Math.max(xa + 1, (int) ((x + 1) * sx));
    int ya = (int) (y * sy), yb = Math.min(rows, Math.max(ya + 1, (int) ((y + 1) * sy)));
    double s = 0; int c = 0;
    for (int yy = ya; yy < yb; yy++) for (int xx = xa; xx < xb; xx++) { s += src[yy * cols + xx]; c++; }
    h[y * W + x] = s / c;
  }

  // Für die Schummerung leicht geglättet (3 × 3), sonst zeichnen sich die Streifen der
  // Bathymetrie-Messfahrten als Rauschen ab.
  double[] hs = new double[W * H];
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    double s = 0; int c = 0;
    for (int yy = Math.max(0, y - 1); yy <= Math.min(H - 1, y + 1); yy++)
      for (int d = -1; d <= 1; d++) { s += h[yy * W + (x + d + W) % W]; c++; }
    hs[y * W + x] = s / c;
  }

  BufferedImage height = new BufferedImage(W, H, BufferedImage.TYPE_BYTE_GRAY);
  BufferedImage shade = new BufferedImage(W, H, BufferedImage.TYPE_BYTE_GRAY);
  WritableRaster ho = height.getRaster(), so = shade.getRaster();
  double cell = 360.0 / W * 111320;          // Zellgröße in Metern am Äquator
  double EXAG = 10;                           // Überhöhung für die Schummerung
  double az = Math.toRadians(315), alt = Math.toRadians(45);
  double lx = Math.cos(alt) * Math.sin(az), ly = Math.cos(alt) * Math.cos(az), lz = Math.sin(alt);
  for (int y = 0; y < H; y++) {
    double lat = 84 - (y + 0.5) * 144.0 / H;
    double dx = cell * Math.cos(Math.toRadians(lat)), dy = cell;
    int yn = Math.max(0, y - 1), ys = Math.min(H - 1, y + 1);
    for (int x = 0; x < W; x++) {
      double e = h[y * W + x];
      double g = e < 0 ? 128 + Math.max(-1, e / 11000) * 128 : 128 + 127 * Math.sqrt(Math.min(1, e / 8800));
      ho.setSample(x, y, 0, (int) Math.max(0, Math.min(255, Math.round(g))));
      // Gefälle mit Längenumbruch am Kartenrand
      int xw = (x + W - 1) % W, xe = (x + 1) % W;
      double gx = (hs[y * W + xe] - hs[y * W + xw]) / (2 * dx) * EXAG;
      double gy = (hs[yn * W + x] - hs[ys * W + x]) / ((ys - yn) * dy) * EXAG;   // nach Norden positiv
      // Flächennormale (−gx, −gy, 1), Licht aus Nordwest
      double n = Math.sqrt(gx * gx + gy * gy + 1);
      double L = (-gx * lx - gy * ly + lz) / n;
      double v = 128 + (L - lz) * 220;
      so.setSample(x, y, 0, (int) Math.max(0, Math.min(255, Math.round(v))));
    }
  }
  write(height, a[1], q);
  write(shade, a[2], q);
}

static void write(BufferedImage img, String file, float q) throws IOException {
  ImageWriter wr = ImageIO.getImageWritersByFormatName("jpeg").next();
  ImageWriteParam p = wr.getDefaultWriteParam(); p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
  p.setCompressionQuality(q);
  try (ImageOutputStream os = ImageIO.createImageOutputStream(new File(file))) { wr.setOutput(os); wr.write(null, new IIOImage(img, null, null), p); }
}}
