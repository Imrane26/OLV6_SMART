package ma.olv6;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
class RequestIdFilter extends OncePerRequestFilter {
 static final String HEADER="X-Request-ID";
 static final String KEY="requestId";
 private static final Logger log=LoggerFactory.getLogger(RequestIdFilter.class);

 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,
                                            FilterChain chain) throws ServletException, IOException {
  String id=request.getHeader(HEADER);
  if(id==null || !id.matches("[A-Za-z0-9_-]{1,64}")) id=UUID.randomUUID().toString();
  String previous=MDC.get(KEY);
  MDC.put(KEY,id);
  response.setHeader(HEADER,id);
  long start=System.nanoTime();
  try {
   chain.doFilter(request,response);
  } finally {
   log.info("requestId={} method={} path={} status={} durationMs={}",id,request.getMethod(),
            request.getRequestURI(),response.getStatus(),(System.nanoTime()-start)/1_000_000);
   if(previous==null) MDC.remove(KEY); else MDC.put(KEY,previous);
  }
 }
}
