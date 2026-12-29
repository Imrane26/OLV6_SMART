import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.jar.JarFile;
import java.util.zip.ZipInputStream;

/** Fail the image build if the executable archive is incomplete or damaged. */
class VerifyJar {
    public static void main(String[] args) throws Exception {
        Path path = Path.of(args[0]);
        try (JarFile jar = new JarFile(path.toFile())) {
            var manifest = jar.getManifest();
            if (manifest == null
                || !"org.springframework.boot.loader.launch.JarLauncher".equals(
                    manifest.getMainAttributes().getValue("Main-Class"))
                || !"ma.olv6.Application".equals(manifest.getMainAttributes().getValue("Start-Class"))
                || jar.getEntry("BOOT-INF/classes/ma/olv6/Application.class") == null) {
                throw new IllegalStateException("Expected an executable OLV6 Spring Boot archive");
            }
        }
        try (var zip = new ZipInputStream(Files.newInputStream(path))) {
            while (zip.getNextEntry() != null) {
                zip.transferTo(OutputStream.nullOutputStream());
                zip.closeEntry();
            }
        }
        System.out.println("OLV6 executable archive validated");
    }
}
