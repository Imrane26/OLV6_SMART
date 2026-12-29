package ma.olv6;
import java.util.Map;
public interface InspectionService {
 Map<String,Object> create(Map<String,Object> body);
 Map<String,Object> get(String id);
 Map<String,Object> labels();
 Map<String,Object> confirm(String id,Map<String,Object> body);
}
