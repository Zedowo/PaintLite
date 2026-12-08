// vertex shader
export var vertexShaderSource = `
  attribute vec4 a_position;
  attribute vec2 a_texcord;
  uniform vec2 u_resolution;
  varying vec2 v_texcord;

  void main() {
     vec2 normalizePosition = a_position.xy / u_resolution; // scale to 0 -> 1
     vec2 normalizePositionScaled = normalizePosition * 2.0; // scale between 0 -> 2
     vec2 clipSpace = normalizePositionScaled - 1.0; // scale between -1 -> 1 

     gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
     
     // need to pass along tex coordinates to frag
     v_texcord = a_texcord;
  }
`;

// fragment shader
export var fragmentShaderSource = `
  precision mediump float;
  uniform sampler2D u_image;
  varying vec2 v_texcord;

  void main() {
    gl_FragColor = texture2D(u_image, v_texcord);
  }
`;

// for drawing solid colored shapes
export var shapeVertexShaderSource = `
    attribute vec4 a_position;
    uniform vec2 u_resolution;
    
    void main(){
        vec2 normalizePosition = a_position.xy / u_resolution; // scale to 0 -> 1
        vec2 normalizePositionScaled = normalizePosition * 2.0; // scale between 0 -> 2
        vec2 clipSpace = normalizePositionScaled - 1.0; // scale between -1 -> 1 
        
        gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
    }
`;

export var shapeFragmentShaderSource = `
  precision mediump float;
  uniform vec4 u_color;

  void main() {
    gl_FragColor = u_color;
  }
`;