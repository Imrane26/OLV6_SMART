package ma.olv6;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static ma.olv6.Support.*;

class AsyncMessagingTests {
 @Test void storesJobAndOutboxAndAcceptsResultOnce() throws Exception {
  var store=new DependencyInjectionTests.MemoryStore();
  var json=new ObjectMapper();
  var service=new AsyncMessaging(store,mock(RabbitTemplate.class),json);
  var job=service.enqueue(obj("parcelId","P1","dateFrom","2024-01-01","dateTo","2025-01-01",
                              "trees",List.of(obj("tree_id","T1"))));
  String id=(String)job.get("job_id");
  assertEquals("queued",service.get(id).get("status"));
  assertEquals("pending",store.get("outbox",id).get("status"));
  byte[] body=json.writeValueAsBytes(obj("job_id",id,"status","completed","result",obj("trees",List.of())));
  var message=new Message(body,new MessageProperties());
  service.receive(message);
  service.receive(message);
  assertEquals("completed",service.get(id).get("status"));
 }
 @Test void rejectsEmptyTrees() {
  var service=new AsyncMessaging(new DependencyInjectionTests.MemoryStore(),mock(RabbitTemplate.class),new ObjectMapper());
  assertThrows(IllegalArgumentException.class,()->service.enqueue(
    obj("parcelId","P1","dateFrom","2024-01-01","dateTo","2025-01-01","trees",List.of())));
 }
}
