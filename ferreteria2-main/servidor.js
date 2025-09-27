
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'bd.json');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
function leerBD() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const contenido = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(contenido || '[]');
  } catch (err) {
    console.error('Error', err);
    return [];
  }
}

function escribirBD(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error escribiendo', err);
    return false;
  }
}

let productos = leerBD();


// GET 
app.get('/productos', (req, res) => {
  const { nombre } = req.query;
  if (nombre) {
    const q = nombre.toString().toLowerCase();
    const filtrados = productos.filter(p => {
    
      const campoNombre = (p.nombre || p.descripcion || '').toString().toLowerCase();
      return campoNombre.includes(q);
    });
    return res.json(filtrados);
  }
  res.json(productos);
});

// GET 
app.get('/productos/:id', (req, res) => {
  const id = req.params.id.toString();
  const producto = productos.find(p => p.idProducto !== undefined && p.idProducto.toString() === id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(producto);
});

// POST
app.post('/productos', (req, res) => {
  const { idProducto, codigo, nombre, categoria, precio, cantidad, descripcion } = req.body;
  if (!idProducto || (!nombre && !descripcion)) {
    return res.status(400).json({ error: 'Faltan campos obligatorios: idProducto y nombre/descripcion' });
  }

  const existe = productos.some(p => p.idProducto && p.idProducto.toString() === idProducto.toString());
  if (existe) return res.status(409).json({ error: 'Ya existe un producto con ese id' });

  const nuevo = {
    idProducto,
    codigo: codigo || '',
    nombre: nombre || descripcion || '',
    categoria: categoria || '',
    precio: precio !== undefined ? Number(precio) : 0,
    cantidad: cantidad !== undefined ? Number(cantidad) : 0,
    descripcion: descripcion || ''
  };

  productos.push(nuevo);
  const ok = escribirBD(productos);
  if (!ok) return res.status(500).json({ error: 'No se pudo guardar el producto' });

  res.status(201).json(nuevo);
});

// PUT 
app.put('/productos/:id', (req, res) => {
  const id = req.params.id.toString();
  const index = productos.findIndex(p => p.idProducto !== undefined && p.idProducto.toString() === id);
  if (index === -1) return res.status(404).json({ error: 'Producto no encontrado' });


  const campos = ['codigo', 'nombre', 'categoria', 'precio', 'cantidad', 'descripcion', 'idProducto'];
  campos.forEach(k => {
    if (req.body[k] !== undefined) {
      productos[index][k] = (k === 'precio' || k === 'cantidad') ? Number(req.body[k]) : req.body[k];
    }
  });

  if (req.body.idProducto) {
    const conflictos = productos.filter((p, i) => i !== index && p.idProducto && p.idProducto.toString() === req.body.idProducto.toString());
    if (conflictos.length > 0) {
      return res.status(409).json({ error: 'El idProducto nuevo ya está en uso por otro producto' });
    }
  }

  const ok = escribirBD(productos);
  if (!ok) return res.status(500).json({ error: 'No se pudo actualizar el producto' });

  res.json(productos[index]);
});

app.delete('/productos/:id', (req, res) => {
  const id = req.params.id.toString();
  const index = productos.findIndex(p => p.idProducto !== undefined && p.idProducto.toString() === id);
  if (index === -1) return res.status(404).json({ error: 'Producto no encontrado' });

  const eliminado = productos.splice(index, 1)[0];
  const ok = escribirBD(productos);
  if (!ok) return res.status(500).json({ error: 'No se pudo eliminar el producto' });

  res.json({ mensaje: 'Producto eliminado', producto: eliminado });
});

app.get('/', (req, res) => {
  res.send('API Ferretería');
});


app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
