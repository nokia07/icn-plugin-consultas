/**
 * 
 */
define([ 
"dojo/_base/declare", 
"dojo/_base/lang",
"dojo/dom-style",
"dojo/store/Memory",
"ecm/model/Request",
"ecm/model/ResultSet",
"dijit/tree/ObjectStoreModel"],
	function(declare, lang, domStyle, Memory, Request, ResultSet, ObjectStoreModel) {
	return declare(null, {
		inspectorURL: "",
		inspectorMenuWidget: null,
		//
		constructor: function(/*Object*/ kwArgs){
			lang.mixin(this, kwArgs);
		},
		loadMenu: function(){
			console.log("loading menu...");
			var params = {};
			var desktop = this.getURLParameter("desktop");
			console.log(desktop);
			//
			Request.invokePluginService("PortalUpICN", 
					"GetConfigurationService", {
				requestParams : params,
				requestCompleteCallback : lang.hitch(this, function(response) { 
					// success
					var config = new ResultSet(response);
					console.log(config);
					portalUp.globalConfig.vars = config;
					console.log(portalUp.globalConfig);
				})
			});
		}
		,
		getURLParameter: function(name){ 
			return decodeURIComponent((new RegExp('[?|&]' + name + '=' + '([^&;]+?)(&|#|;|$)').exec(location.search) || [ , "" ])[1].replace(/\+/g, '%20')) || null;
		}
	});
});
