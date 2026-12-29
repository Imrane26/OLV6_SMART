package ma.olv6;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.OptimisticLockingFailureException;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={"service.kind=tracking","spring.datasource.url=jdbc:h2:mem:jpa-test;DB_CLOSE_DELAY=-1"})
class PersistenceTests {
 @Autowired StoredRecordRepository repository;
 @Test void versionRejectsStaleUpdate() {
  var key=new RecordKey("test",UUID.randomUUID().toString());
  repository.saveAndFlush(new StoredRecord(key,"first"));
  var first=repository.findById(key).orElseThrow();
  var stale=repository.findById(key).orElseThrow();
  first.setPayload("updated");
  repository.saveAndFlush(first);
  stale.setPayload("stale");
  assertThrows(OptimisticLockingFailureException.class,()->repository.saveAndFlush(stale));
  assertEquals("updated",repository.findById(key).orElseThrow().getPayload());
 }
 @Test void compositeKeySeparatesKinds() {
  String id=UUID.randomUUID().toString();
  repository.saveAndFlush(new StoredRecord(new RecordKey("test-a",id),"a"));
  repository.saveAndFlush(new StoredRecord(new RecordKey("test-b",id),"b"));
  assertTrue(repository.findByKind("test-a").stream().anyMatch(r->r.getKey().getId().equals(id)));
  assertEquals("b",repository.findById(new RecordKey("test-b",id)).orElseThrow().getPayload());
 }
}
