package ma.olv6;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import static org.junit.jupiter.api.Assertions.*;

class AuthServiceTests {
 @TempDir Path temp;

 @Test void credentialsAndSigningKeyPersistInH2Volume() throws Exception {
  var source=new DriverManagerDataSource("jdbc:h2:file:"+temp.resolve("auth").toString().replace('\\','/')+";DB_CLOSE_DELAY=-1","sa","");
  var db=new JdbcTemplate(source);
  String key=temp.resolve("jwt.pk8").toString();
  var auth=new AuthService(db,new ObjectMapper(),key,"admin","test-password-olv6");
  auth.init();
  String hash=db.queryForObject("SELECT password_hash FROM auth_users WHERE username='admin'",String.class);
  assertNotEquals("test-password-olv6",hash);
  assertTrue(hash.startsWith("$2"));
  assertNull(auth.login("admin","wrong-password"));
  var session=auth.login("admin","test-password-olv6");
  String token=(String)session.get("access_token");
  assertEquals("ADMIN",auth.claims("Bearer "+token).get("role"));
  assertTrue(auth.claims("Bearer "+token+"x").isEmpty());
  auth.createUser("agronome","another-test-password","AGRONOME");
  auth.createUser("farmer","another-test-password","AGRICULTEUR",AuthService.validateParcels(java.util.List.of("P1","P1","P2")));
  assertEquals(java.util.List.of("P1","P2"),auth.parcels("farmer"));
  assertEquals("AGRICULTEUR",auth.login("farmer","another-test-password").get("role"));
  auth.setParcels("farmer",java.util.List.of("P3"));
  assertEquals(java.util.List.of("P3"),auth.parcels("farmer"));
  assertThrows(IllegalArgumentException.class,()->auth.setParcels("agronome",java.util.List.of("P1")));
  assertThrows(IllegalArgumentException.class,()->AuthService.validateParcels(java.util.List.of("../secret")));
  var restarted=new AuthService(db,new ObjectMapper(),key,"ignored","");
  restarted.init();
  assertEquals("admin",restarted.claims("Bearer "+token).get("sub"));
  assertNotNull(restarted.login("agronome","another-test-password"));
  assertEquals(3,restarted.users().size());
  assertEquals(java.util.List.of("P3"),restarted.parcels("farmer"));
  db.execute("SHUTDOWN");
 }
}
