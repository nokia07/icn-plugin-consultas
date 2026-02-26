package co.com.portalup.extension;

import javax.servlet.http.HttpServletRequest;

import com.ibm.ecm.extension.PluginResponseFilter;
import com.ibm.ecm.extension.PluginServiceCallbacks;
import com.ibm.json.java.JSONObject;
import java.util.Enumeration;


public class LogonICNResponseFilter extends PluginResponseFilter {

	public String[] getFilteredServices() {
		return new String[] { "/logon", "/jaxrs/logon" };
	}

	public void filter(String serverType, PluginServiceCallbacks callbacks, HttpServletRequest request,
			JSONObject jsonResponse) throws Exception {
		String user = request.getParameter("userid");
        String password = request.getParameter("password"); 
		Enumeration<?> enume = request.getParameterNames();
		System.err.println("Response Parameters: ");
		while (enume.hasMoreElements()) {
			String key = (String) enume.nextElement();
			String value = request.getParameter(key);
			System.err.println(key + ": " + value);
			jsonResponse.put(key, value); 
		}
		jsonResponse.put("externalToken", user+password);
	}
}
