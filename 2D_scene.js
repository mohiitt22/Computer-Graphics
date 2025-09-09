////////////////////////////////////////////////////////////////////////

/*  
  Assignment - 1
  Name :- Mohit Singh
  Roll No. :- 220667
*/

let mode = 'solid';  // mode for drawing (By Default "Solid")

let gl;
let color;
let animation;
let matrixStack = [];

// mMatrix is called the model matrix, transforms objects
// from local object space to world space.
let mMatrix = mat4.create();
let uMMatrixLocation;
let aPositionLocation;
let uColorLoc;
let shaderProgram;

// Define Range & Direction for Boat Movement
const translationRange = 0.7;
let direction = 1;

// for rotation of the Fan and Moon
let rotationAngleFan = 0.0;
const rotationSpeedFan = 0.08;

// for rotation of the windmill and Moon
let rotationAngleMoon = 0.0;
const rotationSpeedMoon = 0.01;

// Boat 1
let boat1_x = 0.4;
let boat1_y = 0.011;
let boat1_factor = 0.7;
let boat1_dx = 0.0045;
let boat1_color = [0.3, 0, 0.8, 1.0];

// Boat 2
let boat2_x = 0;
let boat2_y = 0;
let boat2_factor = 1;
let boat2_dx = 0.0045;
let boat2_color = [1, 0, 0, 1.0]; 

// --- Stars ---
let stars = [
    [-0.26, 0.70, 0.038, 3.7],
    [-0.14, 0.8, 0.020, 2.7],
    [-0.73, 0.7, 0.026, 3.7],
    [-0.63, 0.5, 0.019, 1.7],
    [-0.64, 0.6, 0.025, 4.7]
];
// --- Bushes ---
let bushes = [
    [-0.79, -0.54, 1.0],
    [-0.155, -0.54, 1.0],
    [-0.11, -1.05, 1.43],
    [1.01, -0.48, 1.2]
];


const vertexShaderCode = `#version 300 es
in vec2 aPosition;
uniform mat4 uMMatrix;

void main() {
    gl_Position = uMMatrix*vec4(aPosition,0.0,1.0);
    gl_PointSize = 5.0;
}`;

const fragShaderCode = `#version 300 es
precision mediump float;
out vec4 fragColor;
uniform vec4 color;

void main() {
    fragColor = color;
}`;

function matrix_push(stack, m) {
    //necessary because javascript only does shallow push
    let copy = mat4.create(m);
    stack.push(copy);
}

function matrix_pop(stack) {
    if (stack.length > 0) return stack.pop();
    else console.log("stack has no matrix to pop!");
}

function deggreetoRadian(degrees) {
    return (degrees * Math.PI) / 180;
}
function vertexShaderSetup(sourceCode) {
    // Create a new vertex shader object
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);

    // Attach the GLSL source code to the shader object
    gl.shaderSource(vertexShader, sourceCode);

    // Compile the shader program
    gl.compileShader(vertexShader);

    // Check for compilation errors
    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
        const errorLog = gl.getShaderInfoLog(vertexShader);
        console.error("Vertex Shader compilation failed:\n" + errorLog);
        gl.deleteShader(vertexShader); // Clean up the faulty shader
        return null;
    }

    return vertexShader; // Return compiled shader
}
function fragmentShaderSetup(sourceCode) {
    // Create a new fragment shader object
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);

    // Attach the GLSL source code to the shader object
    gl.shaderSource(fragmentShader, sourceCode);

    // Compile the shader program
    gl.compileShader(fragmentShader);

    // Check for compilation errors
    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
        const errorLog = gl.getShaderInfoLog(fragmentShader);
        console.error("Fragment Shader compilation failed:\n" + errorLog);
        gl.deleteShader(fragmentShader); // Clean up the faulty shader
        return null;
    }

    return fragmentShader; // Return compiled shader
}
function initShaders(vsSource = (typeof vertexShaderCode !== 'undefined' ? vertexShaderCode : null),
                     fsSource = (typeof fragShaderCode !== 'undefined' ? fragShaderCode : null)) {
    if (!vsSource || !fsSource) {
        console.error("initShaders: no shader source provided and no globals found.");
        return null;
    }

    const program = gl.createProgram();

    // Use whichever compile helper you implemented.
    // If you followed earlier refactor, these exist:
    const vertexShader = (typeof createVertexShader === 'function')
                         ? createVertexShader(vsSource)
                         : (typeof vertexShaderSetup === 'function' ? vertexShaderSetup(vsSource) : null);

    const fragmentShader = (typeof createFragmentShader === 'function')
                         ? createFragmentShader(fsSource)
                         : (typeof fragmentShaderSetup === 'function' ? fragmentShaderSetup(fsSource) : null);

    if (!vertexShader || !fragmentShader) {
        console.error("initShaders: shader compilation failed.");
        if (vertexShader) gl.deleteShader(vertexShader);
        if (fragmentShader) gl.deleteShader(fragmentShader);
        gl.deleteProgram(program);
        return null;
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Shader program linking failed:\n", gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
        return null;
    }

    // optionally detach/delete compiled shaders if you don't need them later:
    gl.detachShader(program, vertexShader);
    gl.detachShader(program, fragmentShader);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    gl.useProgram(program);
    return program;
}
function initGL(canvas) {
    // Try to get the WebGL2 rendering context
    gl = canvas.getContext("webgl2");

    if (!gl) {
        alert("Unable to initialize WebGL2. Your browser or machine may not support it.");
        return null;
    }

    // Store canvas dimensions in the WebGL context
    gl.viewportWidth = canvas.width;
    gl.viewportHeight = canvas.height;

    return gl;
}
function drawSquare(color, mMatrix) {
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
    gl.vertexAttribPointer(aPositionLocation, sqVertexPositionBuffer.itemSize, gl.FLOAT, false, 0, 0);

    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);
    gl.uniform4fv(uColorLoc, color);

    // draw the squaree for different modes
    if (mode === 'solid') {
        gl.drawElements(gl.TRIANGLES, sqVertexIndexBuffer.numItems, gl.UNSIGNED_SHORT, 0);
    }
    else if (mode === 'wireframe') {
        gl.drawElements(gl.LINE_LOOP, sqVertexIndexBuffer.numItems, gl.UNSIGNED_SHORT, 0);
    }
    else if (mode === 'point') {
        gl.drawElements(gl.POINTS, sqVertexIndexBuffer.numItems, gl.UNSIGNED_SHORT, 0);
    }    
}
// drawing a square
function initSquareBuffer() {
    // buffer for point locations
    const sqVertices = new Float32Array([
        0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
    ]);
    sqVertexPositionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, sqVertices, gl.STATIC_DRAW);
    sqVertexPositionBuffer.itemSize = 2;
    sqVertexPositionBuffer.numItems = 4;

    // buffer for point indices
    const sqIndices = new Uint16Array([0, 1, 2, 0, 2, 3]);
    sqVertexIndexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sqIndices, gl.STATIC_DRAW);
    sqVertexIndexBuffer.itemsize = 1;
    sqVertexIndexBuffer.numItems = 6;
}
function drawTriangle(color, mMatrix) {
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, triangleBuf);
    gl.vertexAttribPointer(aPositionLocation, triangleBuf.itemSize, gl.FLOAT, false, 0, 0);

    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleIndexBuf);
    gl.uniform4fv(uColorLoc, color);

    // draw the triangle for different modes
    if (mode === 'solid') {
        gl.drawElements(gl.TRIANGLES, triangleIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
    else if (mode === 'wireframe') {
        gl.drawElements(gl.LINE_LOOP, triangleIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
    else if (mode === 'point') {
        gl.drawElements(gl.POINTS, triangleIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
}
// drawing a triangle
function initTriangleBuffer() {
    // buffer for point locations
    const triangleVertices = new Float32Array([0.0, 0.5, -0.5, -0.5, 0.5, -0.5]);
    triangleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, triangleVertices, gl.STATIC_DRAW);
    triangleBuf.itemSize = 2;
    triangleBuf.numItems = 3;

    // buffer for point indices
    const triangleIndices = new Uint16Array([0, 1, 2]);
    triangleIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangleIndices, gl.STATIC_DRAW);
    triangleIndexBuf.itemsize = 1;
    triangleIndexBuf.numItems = 3;
}
function drawCircle(color, mMatrix) {
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, circleBuf);
    gl.vertexAttribPointer(aPositionLocation, circleBuf.itemSize, gl.FLOAT, false, 0, 0);

    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, circleIndexBuf);
    gl.uniform4fv(uColorLoc, color);

    // draw the circle for different modes
    if (mode === 'solid') {
        gl.drawElements(gl.TRIANGLES, circleIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
    else if (mode === 'wireframe') {
        gl.drawElements(gl.LINE_LOOP, circleIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
    else if (mode === 'point') {
        gl.drawElements(gl.POINTS, circleIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
}
// drawing a circle
function initCircleBuffer(numSegments=50) {
    // buffer for point locations
    const verts = [];
    verts.push(0,0);
    const delta = (2 * Math.PI) / numSegments;
    for (let i = 0; i < numSegments; i++) {
      const angle = delta * i;
      verts.push(Math.cos(angle), Math.sin(angle));
    }
    const circleVertices = new Float32Array(verts);
    circleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, circleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, circleVertices, gl.STATIC_DRAW);
    circleBuf.itemSize = 2;
    circleBuf.numItems = numSegments + 1;

    // buffer for point indices
    const triIndices = [];
    for (let i = 0; i < numSegments; i++) {
        triIndices.push(0, i + 1, (i + 1) % numSegments + 1);
    }
    const circleIndices = new Uint16Array(triIndices);
    circleIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, circleIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, circleIndices, gl.STATIC_DRAW);
    circleIndexBuf.itemsize = 1;
    circleIndexBuf.numItems = triIndices.length;
}
function drawRays(color, mMatrix) {
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, rayBuf);
    gl.vertexAttribPointer(aPositionLocation, rayBuf.itemSize, gl.FLOAT, false, 0, 0);
    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rayIndexBuf);
    gl.uniform4fv(uColorLoc, color);

    // draw rays
    if (mode === 'point') {
        gl.drawElements(gl.POINTS, rayIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    } else { // for both "solid" and "wireframe"
        gl.drawElements(gl.LINES, rayIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
}
// this function is for creating the rays of the Moon
function initRayBuffer(numSpikes = 8) {
    // buffer for point locations
    const verts = [0.0, 0.0];
    const step = (2 * Math.PI) / numSpikes;
    for (let i = 0; i < numSpikes; i++) {
        const ang = i * step;
        verts.push(Math.cos(ang), Math.sin(ang));
    }
    const rayVertices = new Float32Array(verts);
    rayBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, rayBuf);
    gl.bufferData(gl.ARRAY_BUFFER, rayVertices, gl.STATIC_DRAW);
    rayBuf.itemSize = 2;
    rayBuf.numItems = verts.length / 2;
    
    // buffer for point indices
    const idx = [];
    for (let i = 1; i <= numSpikes; i++) {
        idx.push(0, i);
    }
    const rayIndices = new Uint16Array(idx);
    rayIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rayIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, rayIndices, gl.STATIC_DRAW);
    rayIndexBuf.itemSize = 1;
    rayIndexBuf.numItems = idx.length;
}
// Sun Rays Geometry Setup and Rendering
// Function to render moon rays
function renderRays(rayColor, modelMatrix) {
    // pass transformation matrix to shader
    gl.uniformMatrix4fv(uMMatrixLocation, false, modelMatrix);

    // bind vertex buffer containing ray points
    gl.bindBuffer(gl.ARRAY_BUFFER, rayVertexBuffer);
    gl.vertexAttribPointer(aPositionLocation, rayVertexBuffer.itemSize, gl.FLOAT, false, 0, 0);

    // bind index buffer describing ray connections
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rayElementBuffer);
    gl.uniform4fv(uColorLoc, rayColor);

    // choose drawing mode
    if (mode === "point") {
        gl.drawElements(gl.POINTS, rayElementBuffer.numItems, gl.UNSIGNED_SHORT, 0);
    } else {
        gl.drawElements(gl.LINES, rayElementBuffer.numItems, gl.UNSIGNED_SHORT, 0);
    }
}

// Function to build vertex and index buffers for rays
function setupRayBuffers(spikeCount = 8) {
    // generate center + surrounding points
    const vertices = [0.0, 0.0];  
    const angleStep = (2 * Math.PI) / spikeCount;
    
    for (let i = 0; i < spikeCount; i++) {
        const angle = i * angleStep;
        vertices.push(Math.cos(angle), Math.sin(angle));
    }

    // upload vertex data
    rayVertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, rayVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    rayVertexBuffer.itemSize = 2;
    rayVertexBuffer.numItems = vertices.length / 2;

    // generate line indices (center → outer points)
    const indices = [];
    for (let i = 1; i <= spikeCount; i++) {
        indices.push(0, i);
    }

    // upload index data
    rayElementBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rayElementBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    rayElementBuffer.itemSize = 1;
    rayElementBuffer.numItems = indices.length;
}

function drawFanBlades(mMatrix) {
    const bladeColor = [0.6, 0.65, 0.1, 1];
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, bladeBuf);
    gl.vertexAttribPointer(aPositionLocation, bladeBuf.itemSize, gl.FLOAT, false, 0, 0);

    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bladeIndexBuf);
    gl.uniform4fv(uColorLoc, bladeColor);

    if (mode === 'solid') {
        gl.drawElements(gl.TRIANGLE_FAN, bladeIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    } 
    else if (mode === 'wireframe') {
        gl.drawElements(gl.LINE_LOOP, bladeIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    } 
    else if (mode === 'point') {
        gl.drawElements(gl.POINTS, bladeIndexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    }
}
// this function is for creating the blades of the fan of the mill
// To draw fan just draw a circle and instead of coloring it fully color it in segements
function initFanBladesBuffer(numSegments = 16) {
    // buffer for point locations
    const verts = [0, 0];
    for (let i = 0; i < numSegments; i++) {
        const angle = (2 * Math.PI * i) / numSegments;
        verts.push(Math.cos(angle), Math.sin(angle));
    }
    const bladeVertices = new Float32Array(verts);
    bladeBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bladeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, bladeVertices, gl.STATIC_DRAW);
    bladeBuf.itemSize = 2;
    bladeBuf.numItems = verts.length / 2;

    // buffer for point indices
    const bladeIndices = [];
    for (let i = 1; i < numSegments; i += 4) {
        bladeIndices.push(0, i, i + 1);
    }
    const bladeIndexArray = new Uint16Array(bladeIndices);
    bladeIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bladeIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bladeIndexArray, gl.STATIC_DRAW);
    bladeIndexBuf.itemSize = 1;
    bladeIndexBuf.numItems = bladeIndices.length;
}
function draw_moon(rotationAngle) {
    // initialize the model matrix to identity matrix
    mat4.identity(mMatrix);
    //1. Draw Circle
    matrix_push(matrixStack, mMatrix);
    color = [0.9, 0.9, 0.9, 1];
    mMatrix = mat4.translate(mMatrix, [-0.68, 0.83, 0]);
    mMatrix = mat4.scale(mMatrix, [0.1, 0.1, 1.0]);
    drawCircle(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    //2. DrawRays
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-0.68, 0.83, 0]);
    mMatrix = mat4.scale(mMatrix, [0.12, 0.12, 1.0]);
    mMatrix = mat4.rotate(mMatrix, rotationAngle, [0, 0, 1]);
    renderRays(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);
}
// To create night Sjy 
function drawSky() {
    // initialize the model matrix to identity matrix
    mat4.identity(mMatrix);
    matrix_push(matrixStack, mMatrix);
    color = [0, 0, 0, 1];
    mMatrix = mat4.translate(mMatrix, [0.0, 0.5, 0]);
    mMatrix = mat4.scale(mMatrix, [3.0, 1.2, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);
}
function renderMountains(posX, posY, scaleX, scaleY, uniformColor = false) {
    mat4.identity(mMatrix);

    const baseShade = [0.38, 0.28, 0.22, 0.95];
    const highlightShade = [0.60, 0.47, 0.35, 1.0];

    const layers = [
        {
            x: posX,
            y: posY,
            scaleX: scaleX,
            scaleY: scaleY,
            rotation: 0,
            color: uniformColor ? highlightShade : baseShade
        },
        {
            x: posX + (0.034 * scaleX),
            y: posY + (0.01 * scaleY),
            scaleX: scaleX,
            scaleY: scaleY,
            rotation: 6.5,
            color: highlightShade
        }
    ];

    layers.forEach(layer => {
        matrix_push(matrixStack, mMatrix);
        mMatrix = mat4.translate(mMatrix, [layer.x, layer.y, 0]);
        if (layer.rotation) mMatrix = mat4.rotate(mMatrix, layer.rotation, [0, 0, 1]);
        mMatrix = mat4.scale(mMatrix, [layer.scaleX, layer.scaleY, 1.0]);
        drawTriangle(layer.color, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    });
}


/*
The renderCloud function is now updated to accept five
separate arguments (x, y, scaleX, scaleY, and color)
instead of a single object.
*/
function renderCloud(x, y, scaleX, scaleY, color) {
    matrix_push(matrixStack, mMatrix);
    mat4.identity(mMatrix);
    mMatrix = mat4.translate(mMatrix, [x, y, 0]);
    mMatrix = mat4.scale(mMatrix, [scaleX, scaleY, 1.0]);
    drawCircle(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);
}


function renderGround() {
    const groundColor = [0.0, 0.8, 0.2, 0.8];
    
    mat4.identity(mMatrix);
    mMatrix = mat4.translate(mMatrix, [0.0, -0.6, 0]);
    mMatrix = mat4.scale(mMatrix, [3.0, 1.2, 1.0]);
    drawSquare(groundColor, mMatrix);
}

function road_draw() {
    // initialize the model matrix to identity matrix
    mat4.identity(mMatrix);
    matrix_push(matrixStack, mMatrix);
    color = [0.30, 0.50, 0, 0.9];
    mMatrix = mat4.translate(mMatrix, [0.6, -0.8, 0]);
    mMatrix = mat4.rotate(mMatrix, 7.22, [0, 0, 1]);
    mMatrix = mat4.scale(mMatrix, [1.6, 2, 1.0]);
    drawTriangle(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);
}


function river_draw() {
    mat4.identity(mMatrix);
    
    const riverComponents = [
        {
            color: [0, 0, 0.8, 0.8],
            translate: [0.0, -0.17, 0],
            scale: [3.0, 0.25, 1.0]
        },
        {
            color: [0.94, 0.94, 0.94, 0.8],
            translate: [-0.7, -0.15, 0],
            rotate: 4.7,
            scale: [0.0025, 0.4, 1.0]
        },
        {
            color: [0.94, 0.94, 0.94, 0.8],
            translate: [0.05, -0.1, 0],
            rotate: 4.7,
            scale: [0.0025, 0.4, 1.0]
        },
        {
            color: [0.94, 0.94, 0.94, 0.8],
            translate: [0.8, -0.25, 0],
            rotate: 4.7,
            scale: [0.0025, 0.4, 1.0]
        }
    ];

    riverComponents.forEach(comp => {
        matrix_push(matrixStack, mMatrix);
        mMatrix = mat4.translate(mMatrix, comp.translate);
        if (comp.rotate) mMatrix = mat4.rotate(mMatrix, comp.rotate, [0, 0, 1]);
        mMatrix = mat4.scale(mMatrix, comp.scale);
        drawSquare(comp.color, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    });
}


function boat_draw(t_x, t_y = 0, s = 1, flag_color) {
    mat4.identity(mMatrix);
    mMatrix = mat4.translate(mMatrix, [t_x, t_y, 0]);
    mMatrix = mat4.scale(mMatrix, [s, s, 1.0]);

    const boatComponents = [
        { type: 'base', translate: [0, -0.15, 0], scale: [0.18, 0.06, 1.0], color: [0.83, 0.83, 0.83, 1], drawFunc: drawSquare },
        { type: 'end1', translate: [0.09, -0.15, 0], rotate: -3.15, scale: [0.1, 0.06, 1.0], color: [0.83, 0.83, 0.83, 1], drawFunc: drawTriangle },
        { type: 'end2', translate: [-0.09, -0.15, 0], rotate: -3.15, scale: [0.1, 0.06, 1.0], color: [0.83, 0.83, 0.83, 1], drawFunc: drawTriangle },
        { type: 'support', translate: [-0.03, -0.01, 0], rotate: 5.9, scale: [0.005, 0.23, 1.0], color: [0, 0, 0, 1.0], drawFunc: drawSquare },
        { type: 'holder', translate: [0.01, 0.006, 0], scale: [0.01, 0.25, 1.0], color: [0, 0, 0, 1.0], drawFunc: drawSquare },
        { type: 'flag', translate: [0.115, 0.006, 0], rotate: 4.72, scale: [0.2, 0.2, 1.0], color: flag_color, drawFunc: drawTriangle }
    ];

    boatComponents.forEach(comp => {
        matrix_push(matrixStack, mMatrix);
        let color = comp.color;
        mMatrix = mat4.translate(mMatrix, comp.translate);
        if (comp.rotate) mMatrix = mat4.rotate(mMatrix, comp.rotate, [0, 0, 1]);
        mMatrix = mat4.scale(mMatrix, comp.scale);
        comp.drawFunc(color, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    });
}


function trees_draw(t_x, t_y, s_x = 1.0, s_y = 1.0) {
    mat4.identity(mMatrix);
    mMatrix = mat4.translate(mMatrix, [t_x, t_y, 0]);
    mMatrix = mat4.scale(mMatrix, [s_x, s_y, 1.0]);

    const treeComponents = [
        { type: 'foliage', color: [0.1, 0.35, 0.2, 0.95], pos: [0, 0.45, 0], scale: [0.35, 0.3, 1.0] },
        { type: 'foliage', color: [0.20, 0.55, 0.2, 0.9], pos: [0, 0.50, 0], scale: [0.375, 0.3, 1.0] },
        { type: 'foliage', color: [0.24, 0.65, 0.20, 0.9], pos: [0, 0.55, 0], scale: [0.45, 0.33, 1.0] },
        { type: 'trunk', color: [0.5, 0.3, 0.3, 1.0], pos: [0, 0.15, 0], scale: [0.06, 0.3, 1.0] }
    ];

    treeComponents.forEach(comp => {
        matrix_push(matrixStack, mMatrix);
        color = comp.color;
        mMatrix = mat4.translate(mMatrix, comp.pos);
        mMatrix = mat4.scale(mMatrix, comp.scale);
        
        if (comp.type === 'foliage') {
            drawTriangle(color, mMatrix);
        } else {
            drawSquare(color, mMatrix);
        }
        
        mMatrix = matrix_pop(matrixStack);
    });
}



function bush_draw(t_x = 0, t_y = 0, s = 1.0) {
    mat4.identity(mMatrix);
    mMatrix = mat4.translate(mMatrix, [t_x, t_y, 0]);
    mMatrix = mat4.scale(mMatrix, [s, s, 0]);

    const bushCircles = [
        { position: [-0.14, 0], scale: [0.075, 0.055], color: [0, 0.56, 0, 0.9] },
        { position: [0.14, 0], scale: [0.07, 0.05], color: [0, 0.4, 0, 0.9] },
        { position: [0, 0], scale: [0.13, 0.09], color: [0, 0.51, 0, 0.9] }
    ];

    bushCircles.forEach(circle => {
        matrix_push(matrixStack, mMatrix);
        color = circle.color;
        mMatrix = mat4.translate(mMatrix, [...circle.position, 0]);
        mMatrix = mat4.scale(mMatrix, [...circle.scale, 1.0]);
        drawCircle(color, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    });
}



// The rotation angle is used to roate the blades
function fan_draw(rotationAngle, t_x = 0, ty = 0, factor = 1) {
    mat4.identity(mMatrix);
    mMatrix = mat4.translate(mMatrix, [t_x, ty, 0]);
    mMatrix = mat4.scale(mMatrix, [factor, factor, 1.0]);

    const fanComponents = [
        { translate: [0, -0.25, 0], scale: [0.03, 0.55, 1.0], color: [0, 0, 0, 1.0], drawFunc: drawSquare },
        { translate: [0, 0.06, 0], scale: [0.2, 0.2, 1.0], rotation: -rotationAngle, drawFunc: drawFanBlades },
        { translate: [0, 0.053, 0], scale: [0.03, 0.03, 1.0], color: [0, 0, 0, 1], drawFunc: drawCircle }
    ];

    fanComponents.forEach(comp => {
        matrix_push(matrixStack, mMatrix);
        if (comp.color) color = comp.color;
        mMatrix = mat4.translate(mMatrix, comp.translate);
        if (comp.rotation) mMatrix = mat4.rotate(mMatrix, comp.rotation, [0, 0, 1]);
        mMatrix = mat4.scale(mMatrix, comp.scale);
        
        if (comp.drawFunc === drawFanBlades) {
            comp.drawFunc(mMatrix);
        } else {
            comp.drawFunc(color, mMatrix);
        }
        
        mMatrix = matrix_pop(matrixStack);
    });
}

function renderCarComponent(shape, color, x, y, scaleX, scaleY, rotation) 
{
    saveMatrix(transformationStack, currentMatrix);
    currentMatrix = mat4.translate(currentMatrix, [x, y, 0]);
    if (rotation !== undefined && rotation !== 0) 
    {
        currentMatrix = mat4.rotate(currentMatrix, rotation, [0, 0, 1]);
    }
    currentMatrix = mat4.scale(currentMatrix, [scaleX, scaleY, 1.0]);
    
    if (shape === 'circle') 
    {
        renderCircle(color, currentMatrix);
    } 
    else if (shape === 'rectangle') 
    {
        renderRectangle(color, currentMatrix);
    } 
    else if (shape === 'triangle') 
    {
        renderTriangle(color, currentMatrix);
    }
    
    currentMatrix = restoreMatrixState(transformationStack);
}

/**
 * Renders a single car wheel, including its outer (black) and inner (gray) parts.
 * @param {number} xPos - The horizontal (x) position for the center of the wheel.
 */
function render_wheel(xPos) {
    const yPos = -0.87; // The vertical position is the same for all wheels

    // --- Draw Outer Wheel (Black) ---
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [xPos, yPos, 0]);
    mMatrix = mat4.scale(mMatrix, [0.04, 0.04, 1.0]);
    drawCircle([0, 0, 0, 1], mMatrix);
    mMatrix = matrix_pop(matrixStack); // Restore matrix to state before this part

    // --- Draw Inner Wheel (Gray) ---
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [xPos, yPos, 0]);
    mMatrix = mat4.scale(mMatrix, [0.03, 0.03, 1.0]);
    drawCircle([0.51, 0.51, 0.51, 1], mMatrix);
    mMatrix = matrix_pop(matrixStack); // Restore matrix
}

/**
 * Renders the lower chassis of the car, including the main rectangular body
 * and the two triangular ends.
 */
function render_car_lower_body() {
    const bodyColor = [0, 0, 0.7, 0.7];
    const yPos = -0.8;

    // --- Draw Main Body (Rectangle) ---
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-0.5, yPos, 0]);
    mMatrix = mat4.scale(mMatrix, [0.39, 0.1, 1.0]);
    drawSquare(bodyColor, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    // --- Draw Back End (Triangle) ---
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-0.695, yPos, 0]); // Explicit position
    mMatrix = mat4.rotate(mMatrix, 6.285, [0, 0, 1]);
    mMatrix = mat4.scale(mMatrix, [0.14, 0.1, 1.0]);
    drawTriangle(bodyColor, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    // --- Draw Front End (Triangle) ---
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-0.305, yPos, 0]); // Explicit position
    mMatrix = mat4.rotate(mMatrix, 6.285, [0, 0, 1]);
    mMatrix = mat4.scale(mMatrix, [0.14, 0.1, 1.0]);
    drawTriangle(bodyColor, mMatrix);
    mMatrix = matrix_pop(matrixStack);
}

/**
 * Main function to render the entire car by calling the helper functions.
 */
function render_car() {
    // Reset the model matrix to start drawing the car from a clean state
    mat4.identity(mMatrix);
    let color;

    // --- Car Top (Roof and Glass) ---
    // Roof (Circle)
    matrix_push(matrixStack, mMatrix);
    color = [0, 0, 1, 1];
    mMatrix = mat4.translate(mMatrix, [-0.5, -0.74, 0]);
    mMatrix = mat4.scale(mMatrix, [0.16, 0.09, 1.0]);
    drawCircle(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    // Glass (Square)
    matrix_push(matrixStack, mMatrix);
    color = [0.8, 0.8, 0.8, 1];
    mMatrix = mat4.translate(mMatrix, [-0.5, -0.72, 0]);
    mMatrix = mat4.scale(mMatrix, [0.17, 0.1, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    // --- Wheels (Explicit calls to the helper function) ---
    render_wheel(-0.63); // Back wheel
    render_wheel(-0.36); // Front wheel

    // --- Lower Body (Single call to the helper function) ---
    render_car_lower_body();
}


function house_body_draw() {
    // initialize the model matrix to identity matrix
    mat4.identity(mMatrix);

    // --- House Wall ---
    matrix_push(matrixStack, mMatrix);
    color = [0.89, 0.89, 0.89, 1];
    mMatrix = mat4.translate(mMatrix, [-0.55, -0.525, 0]);
    mMatrix = mat4.scale(mMatrix, [0.5, 0.25, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    // --- Windows ---
    color = [0.95, 0.6, 0, 0.9];
    let windowOffsets = [-0.68, -0.42];
    for (let i = 0; i < windowOffsets.length; i++) {
        matrix_push(matrixStack, mMatrix);
        mMatrix = mat4.translate(mMatrix, [windowOffsets[i], -0.47, 0]);
        mMatrix = mat4.scale(mMatrix, [0.081, 0.081, 1.0]);
        drawSquare(color, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    }

    // --- Door ---
    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [-0.55, -0.56, 0]);
    mMatrix = mat4.scale(mMatrix, [0.08, 0.18, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);
}

function house_draw() {
    // --- Roof ---
    mat4.identity(mMatrix);

    // roof base (rectangle)
    matrix_push(matrixStack, mMatrix);
    color = [1.0, 0.2, 0.0, 0.9];
    mMatrix = mat4.translate(mMatrix, [-0.55, -0.3, 0]);
    mMatrix = mat4.scale(mMatrix, [0.4, 0.2, 1.0]);
    drawSquare(color, mMatrix);
    mMatrix = matrix_pop(matrixStack);

    // roof side triangles (left and right)
    let triangleOffsets = [-0.75, -0.35];
    for (let i = 0; i < triangleOffsets.length; i++) {
        matrix_push(matrixStack, mMatrix);
        mMatrix = mat4.translate(mMatrix, [triangleOffsets[i], -0.3, 0]);
        mMatrix = mat4.rotate(mMatrix, 6.285, [0, 0, 1]);
        mMatrix = mat4.scale(mMatrix, [0.25, 0.2, 1.0]);
        drawTriangle(color, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    }

    // --- Call walls, windows, door ---
    house_body_draw();
}




function scene_draw() {
    gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
    gl.clearColor(0.95, 0.95, 0.95, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (animation) {
        window.cancelAnimationFrame(animation);
    }

    function animate() {
        rotationAngleMoon += rotationSpeedMoon;
        rotationAngleFan += rotationSpeedFan;

        drawSky();

        draw_moon(rotationAngleMoon);

        // Call for the first cloud segment
        renderCloud(-0.78, 0.54, 0.21, 0.14, [0.61, 0.61, 0.61, 1.0]);

        // Call for the second cloud segment
        renderCloud(-0.54, 0.51, 0.17, 0.10, [1.0, 1.0, 1.0, 1.0]);

        // Call for the third cloud segment
        renderCloud(-0.34, 0.51, 0.06, 0.06, [0.76, 0.76, 0.76, 1.0]);


        renderMountains(-0.6, 0.09, 1.2, 0.4);
        renderMountains(-0.076, 0.09, 1.8, 0.55);
        renderMountains(0.7, 0.12, 1.0, 0.3, true);

        renderGround();

        road_draw()

        river_draw();

        
        trees_draw(0.77, -0.02, 0.98, 0.98); 
        trees_draw(0.5, -0.02, 1.1, 1.1);  
        trees_draw(0.22, -0.02, 1.0, 1.0);

        // update boat location
        boat1_x += boat1_dx;
        boat2_x += boat2_dx;

        // Boundary check using the new individual variables
        if (Math.abs(boat1_x) > (translationRange + 0.2)) boat1_dx *= -1;
        if (Math.abs(boat2_x) > (translationRange + 0.1)) boat2_dx *= -1;
        
        boat_draw(boat1_x, boat1_y, boat1_factor, boat1_color);
        boat_draw(boat2_x, boat2_y, boat2_factor, boat2_color);

        fan_draw(rotationAngleFan, 0.5,0.01,0.7);
        fan_draw(rotationAngleFan, 0.65, 0.05, 1.05);

        

        for (let i = 0; i < stars.length; i++) {
            star_draw(stars[i][0], stars[i][1], stars[i][2], stars[i][3]);
        }


        for (let i = 0; i < bushes.length; i++) {
            bush_draw(bushes[i][0], bushes[i][1], bushes[i][2]);
        }


        // To use it, you would simply call:
        render_car();
                
        house_draw();
        

        

        animation = window.requestAnimationFrame(animate);
    }
    animate();
}

function star_draw(x, y, size, blinkSpeed) {
    const currentTime = performance.now() * 0.001;
    const oscillation = Math.sin(currentTime * blinkSpeed);
    const intensityFactor = 1.0 + 0.35 * Math.exp(-0.1 * Math.abs(oscillation)) * oscillation;
    const scaledSize = size * intensityFactor;
    const starColor = [1.0, 1.0, 1.0, 1.0];

    const renderStarRay = (rayNumber) => {
        matrix_push(matrixStack, mMatrix);
        const angle = rayNumber * (Math.PI / 2);
        mMatrix = mat4.rotateZ(mMatrix, angle);
        mMatrix = mat4.translate(mMatrix, [0.0, 0.5, 0.0]);
        mMatrix = mat4.scale(mMatrix, [0.4, 1.0, 1.0]);
        drawTriangle(starColor, mMatrix);
        mMatrix = matrix_pop(matrixStack);
    };

    matrix_push(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix, [x, y, 0]);
    mMatrix = mat4.scale(mMatrix, [scaledSize, scaledSize, 1.0]);

    for (let i = 0; i < 4; i++) {
        renderStarRay(i);
    }

    mMatrix = matrix_pop(matrixStack);
}

function webGLStart() {
    const canvas = document.getElementById("2D_Scene");
    initGL(canvas);

    // initShaders will use the global shader strings if you don't pass parameters
    shaderProgram = initShaders(); // or initShaders(vertexShaderCode, fragShaderCode);

    if (!shaderProgram) {
        console.error("webGLStart: shader program failed to initialize.");
        return;
    }

    // IMPORTANT: assign to the global variables (do NOT use const/let here)
    aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
    if (aPositionLocation === -1) {
        console.warn("Attribute 'aPosition' not found in shader (location = -1).");
    } else {
        gl.enableVertexAttribArray(aPositionLocation);
    }

    uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");
    if (uMMatrixLocation === null) {
        console.warn("Uniform 'uMMatrix' not found in shader.");
    }

    uColorLoc = gl.getUniformLocation(shaderProgram, "color");
    if (uColorLoc === null) {
        console.warn("Uniform 'color' not found in shader.");
    }

    // Initialize geometry buffers
    initSquareBuffer();
    initTriangleBuffer();
    initCircleBuffer();
    setupRayBuffers();
    initFanBladesBuffer();

    // Start rendering
    scene_draw();
}
function updateRenderingMode(newRenderMode) 
{
    currentRenderMode = newRenderMode;
    scene_draw();
}

// Public interface functions for compatibility
function start() 
{
    initializeWebGLApplication();
}

function changeView(newMode) 
{
    updateRenderingMode(newMode);
}
//to change view on button getting pressed
function changeView(m) {
    mode = m;
    scene_draw();
}