package co.com.portalup.extension;

import com.ibm.ecm.extension.PluginService;
import com.ibm.ecm.extension.PluginServiceCallbacks;
import com.ibm.json.java.JSONArray;
import com.ibm.json.java.JSONObject;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.Iterator;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

public class GetConfigurationService extends PluginService {
   public String getId() {
      return "GetConfigurationService";
   }

   public String getOverriddenService() {
      return null;
   }

   public void execute(PluginServiceCallbacks callbacks, HttpServletRequest request, HttpServletResponse response) throws Exception {
      String configuration = callbacks.loadConfiguration();
      JSONObject out = this.PluginConfigurationToJSON(configuration);
      PrintWriter responseWriter = response.getWriter();
      try {
         responseWriter.print(out.toString());
         responseWriter.flush();
      } finally {
         responseWriter.close();
      }
   }

   private JSONObject PluginConfigurationToJSON(String configuration) throws IOException {
      JSONObject out = new JSONObject();
      JSONObject configObject = JSONObject.parse(configuration);
      Object obj = configObject.get("configuration");
      if (obj instanceof JSONArray) {
         JSONArray configArray = (JSONArray)obj;
         Iterator<?> var6 = configArray.iterator();

         while(var6.hasNext()) {
            Object object = var6.next();
            if (object instanceof JSONObject) {
               JSONObject item = (JSONObject)object;
               String key = item.get("name") != null ? item.get("name").toString() : null;
               String value = item.get("value") != null ? item.get("value").toString() : null;
               if (key != null && value != null) {
                  out.put(key, value);
               }
            }
         }
      }

      return out;
   }
}
