const http = require('http');

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 80,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    if (token) options.headers['Authorization'] = 'Bearer ' + token;
    
    const req = http.request(options, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function run() {
  const login = await request('POST', '/api/auth/login', {username: 'admin', password: 'password123'});
  console.log('Login:', login);
  
  const jobs = await request('GET', '/api/jobs', null, login.accessToken);
  const job = jobs[0];
  const part = job.parts[0];
  console.log('Original part:', part.id, 'material_name:', part.material_name);
  
  const update = await request('PUT', '/api/parts/' + part.id, {
    part_number: part.part_number,
    description: part.description,
    quantity: part.quantity,
    material_id: '3',
    new_material_name: '',
    assigned_to: part.assigned_to,
    due_date: part.due_date
  }, login.accessToken);
  console.log('Update result:', update);
  
  const jobAfter = await request('GET', '/api/jobs/' + job.id, null, login.accessToken);
  const partAfter = jobAfter.parts.find(p => p.id === part.id);
  console.log('Updated part:', partAfter.id, 'material_name:', partAfter.material_name);
}

run();
