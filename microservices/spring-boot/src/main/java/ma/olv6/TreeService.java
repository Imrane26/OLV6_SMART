package ma.olv6;
import java.util.Map;
public interface TreeService {
 Map<String,Object> get(String id);
 Map<String,Object> add(String id,Map<String,Object> body);
 Map<String,Object> associate(Map<String,Object> body);
}
