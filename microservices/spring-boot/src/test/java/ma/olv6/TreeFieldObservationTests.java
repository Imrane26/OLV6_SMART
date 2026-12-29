package ma.olv6;

import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static ma.olv6.Support.obj;

class TreeFieldObservationTests {
 @Test void preservesFieldMeasurementAndSource() {
  var service=new TreeServiceImpl(null);
  var observation=service.obs(obj("x",-6.84,"y",32.43,"date","2023-10-05","parcelId","OLEA-FBS",
      "spad",77.5,"crs","EPSG:4326","source","https://doi.org/10.5281/zenodo.10920137"));
  assertEquals(77.5,observation.get("spad"));
  assertEquals("EPSG:4326",observation.get("crs"));
  assertEquals("https://doi.org/10.5281/zenodo.10920137",observation.get("source"));
 }
 @Test void rejectsNegativeSpad() {
  assertThrows(IllegalArgumentException.class,()->new TreeServiceImpl(null).obs(
      obj("x",0,"y",0,"date","2023-10-05","parcelId","P","spad",-1)));
 }
}
