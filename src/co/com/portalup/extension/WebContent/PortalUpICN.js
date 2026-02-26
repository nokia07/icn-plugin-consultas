require([
"dojo/_base/declare",
"dojo/aspect",
"dojo/_base/lang",
"ecm/model/Desktop",
"ecm/widget/viewer/ContentViewer",
"portalUpICNDojo/PortalUpMenu",
"portalUpICNDojo/UTIF",
"ecm/model/Request"], 
function(declare, aspect, lang, Desktop, ContentViewer, PortalUpMenu, UTIF, Request) {		
	/**
	 * Use this function to add any global JavaScript methods your plug-in requires.
	 */
	aspect.after(Desktop, "onDesktopLoaded", function() {
		console.log("Load PortalUp 1.0.1 version...");
		console.log(UTIF)
	});
	
	lang.setObject("MenuPortalUp", {
		createMenu : function(UUID, repository, menuWidget){
			console.info(UUID);
			//console.info(repository);
			//console.info(menuWidget);
			console.log("creating menu...");
			var portalUpMenu = new PortalUpMenu();
			portalUpMenu.loadMenu();
		}
	});
	
	lang.setObject("portalUp.globalConfig", {
        version: "1.0.1",
        vars: null
    });

	aspect.after(Desktop, "logon", function(response) {
        console.log("✅ Usuario logueado en ICN");
        console.log("🔐 Response completo:", response);
        // Obtiene tu token agregado por el filtro Java
        if (response && response.externalToken) {
            window.EXTERNAL_TOKEN = response.externalToken;
            console.log("🔥 Token externo capturado:", window.EXTERNAL_TOKEN);
        }
    });
	
	aspect.after(Request, "postService", function(serviceName, requestOptions) {
        if (serviceName === "logon" || serviceName === "/jaxrs/logon") {
            const response = requestOptions.response;
			console.log("🎯 Response desde postService:", response);
            if (response && response.externalToken) {
                window.EXTERNAL_TOKEN = response.externalToken;
                console.log("🎯 Token externo interceptado desde postService:", window.EXTERNAL_TOKEN);
            }
        }
    });
	
});
