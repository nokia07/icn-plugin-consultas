define([
		"dojo/_base/declare",
		"dijit/_TemplatedMixin",
		"dijit/_WidgetsInTemplateMixin",
		"ecm/widget/admin/PluginConfigurationPane",
		"dojo/text!./templates/ConfigurationPane.html"
	],
	function(declare, _TemplatedMixin, _WidgetsInTemplateMixin, PluginConfigurationPane, template) {

		return declare("PortalUpICNDojo.ConfigurationPane", [ PluginConfigurationPane, _TemplatedMixin, _WidgetsInTemplateMixin], {
		
		templateString: template,
		widgetsInTemplate: true,
	
		load: function(callback) {
			if (this.configurationString) {
				var jsonConfig = JSON.parse(this.configurationString);
				console.info(jsonConfig);
				this.viewerPortalUpURLField.set('value',
						jsonConfig.configuration[0].value);
			}
		},
		
		_onParamChange : function() {
			var configArray = new Array();
			var viewerPortalUpURLField = {
				name : "viewerPortalUpURLField",
				value : this.viewerPortalUpURLField.get('value')
			};
			configArray.push(viewerPortalUpURLField);
			//
			var configJson = {
				"configuration" : configArray
			};
			this.configurationString = JSON.stringify(configJson);
			this.onSaveNeeded(true);
		},
		
		validate: function() {
			if (!this.viewerPortalUpURLField.isValid())
				return false;
			return true;
		}
	});
});
