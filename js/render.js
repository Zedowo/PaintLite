import {
    vertexShaderSource,
    fragmentShaderSource,
    shapeVertexShaderSource,
    shapeFragmentShaderSource
} from "./shaders.js";

export function createRenderer(canvas, artWidth, artHeight, pixels) {

    var gl = canvas.getContext("webgl");
    if (!gl) {
        throw new Error ("WebGL is not available");
    }

    // Use our boilerplate utils to compile the shaders and link into a program
    // note: not an error, editor warning; webglUtils is provivded by webgl-utils.js, which is loaded in index.html
    var program = webglUtils.createProgramFromSources(gl, [vertexShaderSource, fragmentShaderSource]);
    var shapeProgram = webglUtils.createProgramFromSources(gl, [shapeVertexShaderSource, shapeFragmentShaderSource]);

    // look up where the vertex data needs to go.
    var positionAttributeLocation = gl.getAttribLocation(program, "a_position");
    var shapePositionAttributeLocation = gl.getAttribLocation(shapeProgram, "a_position");

    // look up uniform locations
    var resolutionUniformLocation = gl.getUniformLocation(program, "u_resolution");
    var shapeResolutionUniformLocation = gl.getUniformLocation(shapeProgram, "u_resolution");

    // look up the shader inputs
    var texcordLocation = gl.getAttribLocation(program, "a_texcord");
    var imgLocation = gl.getUniformLocation(program, "u_image");
    var shapeColorLocation = gl.getUniformLocation(shapeProgram, "u_color");

    //-- buffers --

    // Create a pos + tex + shape buffer
    var positionBuffer = gl.createBuffer();
    var texcordBuffer = gl.createBuffer();
    var shapeBuffer = gl.createBuffer();

    var positions = [
        0, 0,
        artWidth, 0,
        0, artHeight,
        0, artHeight,
        artWidth, 0,
        artWidth, artHeight,
    ];

    var texcords = [
        0, 0,
        1, 0,
        0, 1,
        0, 1,
        1, 0,
        1, 1,
    ];

    // bind buffers (one after the other, so it doesn't target same buffer)
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, texcordBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texcords), gl.STATIC_DRAW);

    // create + select texture, put texture on unit 0
    var texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    // display colors + clamp texture cords, then upload
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, artWidth, artHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    // -- functions --

    function uploadPixels(pixels){
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, artWidth, artHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    }

    function draw(shapes, selectedRectangle){
        webglUtils.resizeCanvasToDisplaySize(gl.canvas);

        // Tell WebGL how to convert from clip space to pixels
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

        // Clear the canvas
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        // Tell it to use our program (pair of shaders)
        gl.useProgram(program);

        // Turn on the attribute
        gl.enableVertexAttribArray(positionAttributeLocation);

        // Bind the position buffer.
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

        // Tell the attribute how to get data out of positionBuffer (ARRAY_BUFFER)
        var size = 2;          // 2 components per iteration
        var type = gl.FLOAT;   // the data is 32bit floats
        var normalize = false; // don't normalize the data
        var stride = 0;        // 0 = move forward size * sizeof(type) each iteration to get the next position
        var offset = 0;        // start at the beginning of the buffer
        gl.vertexAttribPointer(
            positionAttributeLocation, size, type, normalize, stride, offset);

        // set the resolution
        gl.uniform2f(resolutionUniformLocation, gl.canvas.width, gl.canvas.height);

        gl.enableVertexAttribArray(texcordLocation);
        gl.bindBuffer(gl.ARRAY_BUFFER, texcordBuffer);
        gl.vertexAttribPointer(texcordLocation, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(imgLocation, 0);

        // draw
        gl.drawArrays(gl.TRIANGLES, 0, 6); // note: shape, offset, count

        // now draw shapes
        // order: clear -> draw raster -> draw shapes
        for (var i = 0; i < shapes.length; i++){
            if (shapes[i].type === "rectangle") { drawRectangle(shapes[i]); }
        }

        if (selectedRectangle !== null){ drawRectangle(selectedRectangle, true); }

    }

    function drawRectangle(shape, drawOutline){
        var x = shape.x;
        var y = shape.y;
        var width = shape.width;
        var height = shape.height;

        var color = shape.color;

        var positions = [
            x, y,
            x+width, y,
            x, y+height,
            x, y+height,
            x+width, y,
            x+width, y+height,
        ];

        if (drawOutline){
            // replace positions with border outline corners
            positions = [
                x, y,
                x + width, y,
                x, y + height,
                x + width, y + height
            ]
        }

        // select shape shader program
        gl.useProgram(shapeProgram);

        // shape doesn't sample texture
        gl.disableVertexAttribArray(texcordLocation);

        // bind buffers
        gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.DYNAMIC_DRAW); // dynamic = data may change repeatedly (like when shapes move)

        // connect buffer to position attribute
        gl.enableVertexAttribArray(shapePositionAttributeLocation);
        gl.vertexAttribPointer(shapePositionAttributeLocation, 2, gl.FLOAT, false, 0, 0); // set buffer settings (how to read)

        // give canvas dimensions
        gl.uniform2f(shapeResolutionUniformLocation, gl.canvas.width, gl.canvas.height);

        if (drawOutline) { color = [0, 0, 0, 255]; } // set to black

        // give color
        gl.uniform4f(shapeColorLocation,
            color[0] / 255,
            color[1] / 255,
            color[2] / 255,
            color[3] / 255,
        ); // note: shader uses 0 -> 1 range

        // draw
        if (drawOutline) { gl.drawArrays(gl.LINE_LOOP, 0, 4); } // black border
        else { gl.drawArrays(gl.TRIANGLES, 0, 6); } // filled rectangle

    }

    return {uploadPixels, draw};

}