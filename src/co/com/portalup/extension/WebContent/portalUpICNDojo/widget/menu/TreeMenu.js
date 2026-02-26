/**
 * Licensed Materials - Property of IBM (C) Copyright IBM Corp. 2012 US Government Users Restricted Rights - Use,
 * duplication or disclosure restricted by GSA ADP Schedule Contract with IBM Corp.
 */

define([
	"dojo/_base/declare",
	"dojo/_base/lang",
	"dojo/_base/event",
	"dojo/keys",
	"dijit/_Widget",
	"dijit/_TemplatedMixin",
	"dijit/_WidgetsInTemplateMixin",
	"ecm/model/Desktop",
	"dojo/store/Memory",
	"dijit/Tree",
	"dijit/registry",
	"dojo/text!./templates/TreeMenu.html"
],

function(declare, lang, event, keys, _Widget, _TemplatedMixin, _WidgetsInTemplateMixin, Desktop, Memory, Tree, registry, template) {

	/**
	 * @name ecm.widget.admin.AdminTree
	 * @class Provides a navigation tree for administration objects such as desktops, labels, menus, plug-ins,
	 *        repositories, settings, and viewer maps.
	 */
	return declare("portalUpICNDojo.widget.menu.TreeMenu", [
		_Widget,
		_TemplatedMixin,
		_WidgetsInTemplateMixin
	], {
		/** @lends ecm.widget.admin.AdminTree.prototype */

		// widgetsInTemplate: Boolean
		// 		Set this to true if your widget contains other widgets
		widgetsInTemplate: true,
		templateString: template,

		_tree: null,
		_treeModel: null,
		_cMenu: null,

		getModel: function() {
			return this._treeModel;
		},

		getTree: function() {
			return this._tree;
		},

		/**
		 * Set the tree model and show the tree.
		 */
		setModel: function(model) {
			this._treeModel = model;
			this._tree = new Tree({
				model: this._treeModel,
				showRoot: false,
				autoExpand: false,
				persist: false,
				"aria-label": ecm.messages.admin_tree_label,
				getIconClass: function(item, opened) {
					return item.cssClass || "defaultIcon";
			    },
			    mayHaveChildren: function(object) {					
			        if (lang.isFunction(model.mayHaveChildren)) {
			            return model.mayHaveChildren(object);
			        }
					return false;			        
			    },
			    onClick: function(item){
			    	//item.action(item.ctxName);
			    }
			});
			this.domNode.appendChild(this._tree.domNode);

			this._connectEvents();
		},

		destroy: function() {			
			this.inherited(arguments);
		},

		/*
		 * Internal functions
		 */

		_getIconClass: function(item, opened) {
			debugger;
			return this._treeModel.getIconClass(item, opened);
		},

		_connectEvents: function() {
			this.connect(Desktop, "onLogout", "_onLogout");
			this.connect(this._tree.domNode, "oncontextmenu", "_onRightClick");
			this.connect(this._tree.domNode, "onkeydown", lang.hitch(this, function(evt) {
				if (evt.shiftKey && evt.keyCode == keys.F10) {
					this._onRightClick(evt);
				}
			}));
		},

		_onLogout: function() {
			// Clean up the tree
			this.getModel()._rootNode.getChildren(lang.hitch(this, function(children) {				
				// Update tree so that if logon again, the expand icon is shown & works
				var childrenNodes = this._tree.rootNode.getChildren();
				for ( var i = 0; i < childrenNodes.length; i++) {
					var childNode = childrenNodes[i];
					if (childNode.item._mayHaveChildren && !childNode.isExpandable) { // this is an item where we deleted the children above
						childNode.isExpandable = true;
						childNode.isExpanded = false;
						if (childNode._expandNodeDeferred) {
							delete childNode._expandNodeDeferred;
						}
						childNode.state = "UNCHECKED";
						childNode._setExpando(false);
					}
				}
			}));
		},

		_onTreeClick: function(item, node, evt) {
			item.onClick();
		},

		_onRightClick: function(evt) {
			
		}
	});

});
