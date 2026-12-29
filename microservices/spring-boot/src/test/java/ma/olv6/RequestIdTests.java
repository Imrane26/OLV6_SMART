package ma.olv6;

import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import static org.junit.jupiter.api.Assertions.*;

class RequestIdTests {
 @Test void propagatesAndRestoresContext() throws Exception {
  var request=new MockHttpServletRequest("POST","/api/tree-changes/jobs");
  request.addHeader("X-Request-ID","test-123");
  var response=new MockHttpServletResponse();
  MDC.put("requestId","previous");
  try {
   new RequestIdFilter().doFilter(request,response,(req,res)->
     assertEquals("test-123",MDC.get("requestId")));
   assertEquals("test-123",response.getHeader("X-Request-ID"));
   assertEquals("previous",MDC.get("requestId"));
  } finally { MDC.remove("requestId"); }
 }
 @Test void replacesInvalidId() throws Exception {
  var request=new MockHttpServletRequest("GET","/health");
  request.addHeader("X-Request-ID","invalid id");
  var response=new MockHttpServletResponse();
  new RequestIdFilter().doFilter(request,response,(req,res)->{});
  assertTrue(response.getHeader("X-Request-ID").matches("[a-f0-9-]{36}"));
  assertNull(MDC.get("requestId"));
 }
}
