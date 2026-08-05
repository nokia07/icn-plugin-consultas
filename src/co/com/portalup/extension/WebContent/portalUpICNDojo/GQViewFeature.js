define([
	"dojo/_base/declare",
    "dojo/_base/lang",
	"dojo/on",
    "dojo/store/Memory",
    "dojo/data/ObjectStore",
	"dijit/tree/ObjectStoreModel",
	"dijit/Tree",
	"dojox/grid/DataGrid",
    "ecm/widget/layout/_LaunchBarPane",
    "ecm/widget/layout/_RepositorySelectorMixin",
    "dojo/text!./templates/GQViewFeature.html",
	"dojo/request/xhr",
	"dojo/json",
	"dojo/dom",
	"dojo/dom-construct",
	"dijit/Dialog",
	"dijit/form/Button",
    "dojo/domReady!"
],
function(
	declare,
    lang,
	on,
    Memory,
    ObjectStore,
	ObjectStoreModel,
	Tree,
    DataGrid,
    _LaunchBarPane,
    _RepositorySelectorMixin,
    template,
	xhr,
	JSON,
	dom,
	domConstruct,
	Dialog,
	Button) {
	/**
	 * @name portalUpICNDojo.GQViewFeature
	 * @class 
	 * @augments ecm.widget.layout._LaunchBarPane
	 */
	return declare("portalUpICNDojo.GQViewFeature", [
		_LaunchBarPane,
		_RepositorySelectorMixin
	], {
		/** @lends portalUpICNDojo.GQViewFeature.prototype */

		templateString: template,
		
		// Set to true if widget template contains DOJO widgets.
		widgetsInTemplate: true,
		
		// Set constant URL_CONTEXT
		URL_CONTEXT_API: "/portalUpApp",
		// Set constant S3FILE
		S3FILE: "S3File",
		
		startup: function() {
    		this.inherited(arguments);
			console.log("startup...");
		},

		postCreate: function() {
			this.logEntry("postCreate");
			this.inherited(arguments);
			/**
			 * Add custom logic (if any) that should be necessary after the feature pane is created. For example,
			 * you might need to connect events to trigger the pane to update based on specific user actions.
			 */
			var treeData = [
			      { id: "root", name: "Documentos", type: "folder" }
			    ];
			this._buildTree(treeData);
			//
			this._gridStore = new Memory({ data: [] });
            var dataStore = new ObjectStore({ objectStore: this._gridStore });
            // Crear el DataGrid y adjuntarlo al div de la plantilla
            this.grid = new DataGrid({
                store: dataStore,
                structure: [
                    { name: "Nombre", field: "key", width: "50%" },
                    { name: "Valor", field: "value", width: "50%" }
                ],
                style: "width:100%; height:100%;",
				// Sobrescribimos el evento de click en fila
			    onRowClick: lang.hitch(this, function(evt) {
			        var idx = evt.rowIndex;                 // índice de la fila
			        var item = this.grid.getItem(idx);      // datos de la fila
			        console.log("Fila clickeada:", item);
			    })
            }, this.gridNode);
            this.grid.startup();
			//
			if (this.btnBuscar) {
			    this.own(on(this.btnBuscar, "click", lang.hitch(this, this._onBuscar)));
			}
			this.logExit("postCreate");
		},
		
		_buildTree: function(treeData) {
			_me = this;
			// 1) crear nuevo store plano
        	var newStore = new Memory({
	            data: treeData,
	            getChildren: function(object){
	                return this.query({ parent: object.id });
	            }
        	});
			// 2) crear nuevo modelo
	        var newModel = new ObjectStoreModel({
	            store: newStore,
	            query: { id: "root" },
	            mayHaveChildren: function(item){
	                return item.type === "folder";
	            }
	        });
			// 3) destruir el Tree anterior (si existe) para limpiar listeners y nodos DOM
	        if (_me.tree) {
	            try {
	                _me.tree.destroyRecursive();
	            } catch (e) {
	                console.warn("Error destruyendo tree previo:", e);
	            }
	            _me.tree = null;
	        }
		    if (_me.treeNode) {
				domConstruct.empty(_me.treeNode);
		    }
			// 4) crear una nueva instancia del Tree con el nuevo modelo
	        _me.tree = new Tree({
	            model: newModel,
				showRoot: false,   // 👈 oculta el nodo raíz
	            getIconClass: function(item, opened){
			        if (!item) return "dijitLeaf";
			
			        // 📁 Carpetas
			        if (item.type === "folder") {
			            return opened ? "dijitFolderOpened" : "dijitFolderClosed";
			        }
					
			        // 📄 Documentos
			        if (item.type === "document") {
				
						var mimeType = item.mimeType;
						if(item.mimeType === null || item.mimeType === "") {
							var filename = "filename." + (_me.extractFileExtensionByTextNode(item.name) ?? "bin");
							mimeType = _me.getMimeType(filename);
						}
						
						console.log("mimeType:", mimeType);
			            switch (true) {
					        case mimeType === "application/pdf":
					            return "icon-pdf";
					        case mimeType.includes("tiff") || mimeType.includes("tif"):
					            return "icon-tiff";
					        case mimeType.includes("png"):
					            return "icon-png";
					        case mimeType.includes("jpeg") || mimeType.includes("jpg"):
					            return "icon-jpg";
					        case mimeType.includes("msword") || mimeType.includes("wordprocessingml"):
					            return "icon-doc";
					        case mimeType.includes("excel") || mimeType.includes("spreadsheetml"):
					            return "icon-xls";
					        default:
					            return "icon-file";
					    }
			        }
			        return "dijitLeaf";
			    },
	            onClick: function(item){
	                // usa _me dentro para acceder a attachPoints y métodos del widget
	                if (item && item.type === "document") {
	                    _me.getDocumentProperties(item.data);
	                } else if (item) {
	                    //dom.byId("propsPane").innerHTML = "<h4>Carpeta seleccionada</h4><b>Nombre:</b> " + (item.name || "");
	                }
	            }
	        });
			_me.tree.placeAt(_me.treeNode);
			// 5) startup para renderizar
        	_me.tree.startup();
		},
		
		getDocumentProperties: function(document) {
		    var _me = this;
			var ICNViewer = true;
		    if (!document || !document.objectStoreName || !document.objId) {
		        console.error("❌ Documento inválido:", document);
		        return;
		    }
			_me._showLoading(true);
		    var payload = {
		        objectstore: document.objectStoreName,
		        documentId: document.objId
		    };
		    console.log("🔎 Solicitando propiedades con:", payload);
		    xhr.post(_me.URL_CONTEXT_API + "/api/documents/properties", {
		        data: JSON.stringify(payload),
		        handleAs: "json",
		        headers: {
		            "Content-Type": "application/json"
		        }
		    }).then(function(response) {
		        console.log("📥 Propiedades recibidas:", response);
		        // Transformar objeto plano en arreglo clave/valor para el grid
		        let idCounter = 1;
				var gridData = [];
				var S3FileKey = "";
		        for (var key in response) {
		            if (key.toLowerCase() !== _me.S3FILE.toLowerCase() && response.hasOwnProperty(key)) {
		                gridData.push({ id: idCounter++, key: key, value: response[key] || "" });
		            } else {
						ICNViewer = false;
						S3FileKey = key;
					}
		        }
				console.debug(gridData);
				_me._loadGridData(gridData);
				if (ICNViewer) {
                    // carga en el viewerPane (ajusta el tamaño según tu layout)
                    //dom.byId("viewerContainer").innerHTML = '<iframe src="/navigator/bookmark.jsp?desktop=' + document.objectStoreName + '&docid=' + document.objId + '&embedded=true" style="width:100%; height:100%; border:none;"></iframe>';
					dom.byId("viewerContainer").innerHTML = '<iframe src="/navigator/bookmark.jsp?desktop=LPADocViewer&feature=BookmarkLayout&repositoryId=' + document.objectStoreName + '&repositoryType=p8&docid=' + document.objId + '&embedded=true" style="width:100%; height:100%; border:none;"></iframe>';
                } else {
					console.log("DocumentTitle", response["DocumentTitle"]);
					var mimeType = response["MimeType"];
					if(response["MimeType"] === null)
						mimeType = _me.getMimeType(response["DocumentTitle"]) ||  "application/pdf";			
					_me.showViewerBase64(response[S3FileKey], mimeType);
				}
                _me._showLoading(false);
		    }, function(err) {
		        console.error("❌ Error consultando propiedades:", err);
		    });
		},
		
		showViewerBase64: function(base64Data, mimeType = "image/png") {
			if(mimeType ===  "image/tiff" || mimeType ===  "image/tif") {
				const binaryData = atob(base64Data);
    			const tiffArrayBuffer = new Uint8Array(binaryData.length);
    			for (let i = 0; i < binaryData.length; i++) {
        			tiffArrayBuffer[i] = binaryData.charCodeAt(i);
    			}

    			const ifds = UTIF.decode(tiffArrayBuffer);
    			UTIF.decodeImage(tiffArrayBuffer, ifds[0]); // Decode the first image in the TIFF
    			const rgba = UTIF.toRGBA8(ifds[0]); // Get RGBA data

    			// Now you can draw this RGBA data onto a canvas
    			const canvas = document.createElement('canvas');
    			canvas.width = ifds[0].width;
    			canvas.height = ifds[0].height;
    			const ctx = canvas.getContext('2d');
    			const imageData = new ImageData(new Uint8ClampedArray(rgba), canvas.width, canvas.height);
    			ctx.putImageData(imageData, 0, 0);
				// Reset container
				dom.byId("viewerContainer").innerHTML = "";
				dom.byId("viewerContainer").appendChild(canvas);
			} else if (mimeType === "application/pdf") {
				const byteCharacters = atob(base64Data);
				const byteNumbers = new Array(byteCharacters.length);
				for (let i = 0; i < byteCharacters.length; i++) {
				    byteNumbers[i] = byteCharacters.charCodeAt(i);
				}
				const byteArray = new Uint8Array(byteNumbers);
				const blob = new Blob([byteArray], { type: "application/pdf" });
				const url = URL.createObjectURL(blob);
				// Insertar iframe con el PDF
				dom.byId("viewerContainer").innerHTML = 
				    `<iframe src="${url}" width="100%" height="100%"></iframe>`;
			} else {
				const img = document.createElement("img");
			    img.src = `data:${mimeType};base64,${base64Data}`;
			    img.style.maxWidth = "100%";
			    img.style.height = "auto";
			
			    const container = document.getElementById("viewerContainer");
			    container.innerHTML = "";
			    container.appendChild(img);
			}
		},
		
		/**
		 * Optional method that sets additional parameters when the user clicks on the launch button associated with 
		 * this feature.
		 */
		setParams: function(params) {
			this.logEntry("setParams", params);
			
			if (params) {
				
				if (!this.isLoaded && this.selected) {
					this.loadContent();
				}
			}
			
			this.logExit("setParams");
		},

		/**
		 * Loads the content of the pane. This is a required method to insert a pane into the LaunchBarContainer.
		 */
		loadContent: function() {
			this.logEntry("loadContent");
			if (!this.repository) {
				this.setPaneDefaultLayoutRepository();
			}
			if (!this.isLoaded) {
				/**
				 * Add custom load logic here. The LaunchBarContainer widget will call this method when the user
				 * clicks on the launch button associated with this feature.
				 */
				this.isLoaded = true;
				this.needReset = false;
			}
			this.logExit("loadContent");
		},
		
		/**
         * Evento al presionar el botón Buscar
         */
        _onBuscar: function() {
            var _me = this;
			_me._showLoading(true);
			var tipo = dijit.byId("tipoId").get("value");
    		var numero = dijit.byId("numId").get("value");

    		var payload = {
      			identificationNumber: numero,
      			typeIdentification: tipo
    		};
    		console.log("Enviando request con:", payload);
		    xhr.post(_me.URL_CONTEXT_API + "/api/documents/queryContent", {
		      data: JSON.stringify(payload),
		      handleAs: "json",
		      headers: {
		        "Content-Type": "application/json"
		      }
		    }).then(function(response) {
		      console.log("Respuesta recibida:", response);
		      // 👉 aquí procesas el response, por ejemplo mostrarlo en el árbol
		      if (response && response.length > 0) {
				_me._clearScreen();
	            let treeData = _me.buildTreeData(response);
	            _me._buildTree(treeData);
				_me._showLoading(false);
		      } else {
				_me._showLoading(false);
            	_me._showAlert("La búsqueda no obtuvo resultados.", "Sin resultados");
				dijit.byId("numId").set("value", "");
				_me._clearScreen();
			  }
		    }, function(err) {
				_me._showLoading(false);
		      	console.error("Error en la consulta:", err);
				_me._showAlert("Ocurrió un error al procesar la búsqueda.", "Error");
				dijit.byId("numId").set("value", "");
				_me._clearScreen();
		    });
        },

		buildTreeData: function (responseJson) {
		    let data = [];
		    let idCounter = 1;
		
		    // Mapa auxiliar para buscar carpetas ya creadas
		    let nodeMap = {};
		
		    // Crear raíz
		    data.push({ id: "root", name: "Documentos", type: "folder" });
		    nodeMap["root"] = "root";
		
		    responseJson.forEach((rootObj) => {
		        let parentId = "root";
		        const folders = rootObj.text.split(",");
		
		        folders.forEach(folderName => {
		            folderName = folderName.trim();
		
		            // Clave única basada en el path completo
		            let pathKey = parentId + "/" + folderName;
		
		            if (!nodeMap[pathKey]) {
		                let folderId = "f" + (idCounter++);
		                data.push({
		                    id: folderId,
		                    name: folderName,
		                    type: "folder",
		                    parent: parentId
		                });
		                nodeMap[pathKey] = folderId;
		            }
		
		            parentId = nodeMap[pathKey]; // actualizar el padre para el siguiente nivel
		        });
		
		        // Ahora los documentos van bajo la última carpeta encontrada
		        if (rootObj.children && rootObj.children.length > 0) {
		            rootObj.children.forEach((child, index) => {
		                let docId = "d" + (idCounter++);
		                data.push({
		                    id: docId,
		                    name: child.text.trim(),
		                    type: "document",
		                    parent: parentId,
		                    viewerUrl: child.viewerUrl || null,
		                    mimeType: child.mimeType || null,
		                    data: child.data || null
		                });
		            });
		        }
		    });
		
		    return data;
		},
		
		/**
         * Método de utilidad para cargar datos en el grid
         */
        _loadGridData: function(datos) {
            this._gridStore.setData(datos);
            this.grid.setStore(new ObjectStore({ objectStore: this._gridStore }));
            this.grid.resize(); // Ajusta tamaños
        },

		/**
         * Muestra/oculta el overlay de carga
         */
        _showLoading: function(show) {
            if (this.loadingNode) {
		        if (show) {
		            this.loadingNode.className = "loadingVisible";
		        } else {
		            this.loadingNode.className = "loadingHidden";
		        }
		    }
        },
		
		_showAlert: function(message, title) {
			// Crear el contenido del dialog
	        var contentNode = domConstruct.create("div", {
	            style: "padding:10px; font-size:14px;",
	            innerHTML: message
	        });
	        // Crear botón Aceptar
	        var okButton = new Button({
	            label: "Aceptar",
	            style: "margin-top: 15px;",
	            onClick: function() {
	                dlg.hide();
	                dlg.destroyRecursive();
	            }
	        });
	        domConstruct.place(okButton.domNode, contentNode);
	        // Crear el Dialog
	        var dlg = new Dialog({
	            title: title || "Notificación",
	            content: contentNode,
	            style: "width: 300px;"
	        });
	        dlg.show();
		},
		
		_clearScreen: function() {
		    var _me = this;
		    // 1. Limpiar Tree
		    if (_me.tree) {
		        try {
		            _me.tree.destroyRecursive();  // destruye instancia
		        } catch (e) {
		            console.warn("Error limpiando tree:", e);
		        }
		        _me.tree = null;
		    }
		    if (_me.treeNode) {
				domConstruct.empty(_me.treeNode);
		    }
		    // 2. Limpiar Grid (si tienes un DataGrid referenciado)
		    if (_me.grid) {
		        try {
					_me._gridStore.setData([]);
            		_me.grid.setStore(new ObjectStore({ objectStore: _me._gridStore }));
            		_me.grid.resize(); // Ajusta tamaños
		        } catch (e) {
		            console.warn("Error limpiando grid:", e);
		        }
		    }
		    // 3. Limpiar Viewer
		    var viewerPane = dojo.byId("viewerPane") || dojo.byId("viewerContainer");
		    if (viewerPane) {
		        viewerPane.innerHTML = "";
		    }
		    console.log("Pantalla limpiada.");
		},
		
		getMimeType: function(filename) {
		  if (typeof filename !== "string" || !filename.includes(".")) {
		    return null; // nombre inválido
		  }
		
		  const ext = filename.split(".").pop().toLowerCase(); // obtiene extensión del archivo
		
		  const mimeTypes = {
		    // Documentos
		    pdf: "application/pdf",
		
		    // Imágenes comunes
		    jpg: "image/jpeg",
		    jpeg: "image/jpeg",
		    png: "image/png",
		    gif: "image/gif",
		    bmp: "image/bmp",
		    tiff: "image/tiff",
		    tif: "image/tiff",
		    webp: "image/webp",
		    svg: "image/svg+xml",
		    heic: "image/heic",
		
		    // Otros comunes
		    txt: "text/plain",
		    csv: "text/csv",
		    json: "application/json",
		    xml: "application/xml"
		  };
		
		  // Busca el tipo MIME, o usa uno genérico por defecto
		  return mimeTypes[ext] || "application/octet-stream";
		},
		
		extractFileExtensionByTextNode: function(text) {
  			const match = text.match(/\[.*?\.([a-zA-Z0-9]+)\]/);
  			return match ? match[1].toLowerCase() : null;
		},
		
		getConfig: function(){
			var config = lang.hitch(MenuPortalUp, "createMenu");
			config();
		},

		/**
		 * Resets the content of this pane.
		 */
		reset: function() {
			this.logEntry("reset");
			
			/**
			 * This is an option method that allows you to force the LaunchBarContainer to reset when the user
			 * clicks on the launch button associated with this feature.
			 */
			this.needReset = false;
			this.logExit("reset");
		}
	});
});
