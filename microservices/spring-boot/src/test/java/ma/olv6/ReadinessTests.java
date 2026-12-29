package ma.olv6;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.client.RestClientException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ReadinessTests {
 private final JdbcTemplate jdbc=mock(JdbcTemplate.class);
 @SuppressWarnings("unchecked")
 private final ObjectProvider<HttpWorkerClient> workers=mock(ObjectProvider.class);
 @Test void trackingNeedsOnlyDatabase() {
  when(jdbc.queryForObject("SELECT 1",Integer.class)).thenReturn(1);
  assertEquals(200,new ReadinessController(jdbc,workers,"tracking").ready().getStatusCode().value());
  verifyNoInteractions(workers);
 }
 @Test void databaseFailureIsNotReady() {
  when(jdbc.queryForObject("SELECT 1",Integer.class)).thenThrow(new DataAccessResourceFailureException("offline"));
  assertEquals(503,new ReadinessController(jdbc,workers,"risk").ready().getStatusCode().value());
 }
 @Test void changeRequiresWorker() {
  when(jdbc.queryForObject("SELECT 1",Integer.class)).thenReturn(1);
  var worker=mock(HttpWorkerClient.class);
  when(workers.getIfAvailable()).thenReturn(worker);
  when(worker.ready()).thenThrow(new RestClientException("offline"));
  assertEquals(503,new ReadinessController(jdbc,workers,"change").ready().getStatusCode().value());
  doReturn(true).when(worker).ready();
  assertEquals(200,new ReadinessController(jdbc,workers,"change").ready().getStatusCode().value());
 }
}
