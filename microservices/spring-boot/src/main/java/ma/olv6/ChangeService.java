package ma.olv6;
import java.util.Map;
import java.util.List;
public interface ChangeService {
 Map<String,Object> analyze(Map<String,Object> body);
 Map<String,Object> get(String id);
 List<Map<String,Object>> list();
}
