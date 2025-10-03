// App.jsx
import React, { useState, useEffect } from 'react';
import { supabase } from './services/supabase';

// --- Responsive Styles ---
const styles = {
  container: {
    padding: '10px',
    fontFamily: 'Arial, sans-serif',
    maxWidth: '1000px',
    margin: '0 auto',
    width: '95%',
  },
  header: {
    textAlign: 'center',
    backgroundColor: '#cce5ff',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '10px',
    color: '#004085',
    fontSize: '1.5rem',
    fontWeight: 'bold',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
  },
  tabContainer: {
    display: 'flex',
    justifyContent: 'space-around',
    marginBottom: '10px',
    flexWrap: 'wrap',
  },
  tabButton: selected => ({
    flex: 1,
    padding: '10px',
    margin: '2px',
    border: 'none',
    borderRadius: '4px',
    backgroundColor: selected ? '#007bff' : '#e2e2e2',
    color: selected ? 'white' : 'black',
    cursor: 'pointer',
    minWidth: '100px',
    textAlign: 'center',
  }),
  card: {
    padding: '15px',
    border: '1px solid #ccc',
    borderRadius: '8px',
    marginBottom: '15px',
  },
  input: {
    padding: '10px',
    marginBottom: '10px',
    borderRadius: '4px',
    border: '1px solid #ccc',
    width: '100%',
    boxSizing: 'border-box',
  },
  button: {
    padding: '10px',
    borderRadius: '4px',
    border: 'none',
    backgroundColor: '#007bff',
    color: 'white',
    cursor: 'pointer',
    margin: '5px 0',
    width: '100%',
    boxSizing: 'border-box',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '10px',
  },
  th: {
    border: '1px solid #ccc',
    padding: '8px',
    backgroundColor: '#f0f0f0',
    textAlign: 'left',
  },
  td: {
    border: '1px solid #ccc',
    padding: '8px',
    textAlign: 'left',
  },
};

// --- Responsive Table Wrapper ---
function ResponsiveTable({ children }) {
  return <div style={{ overflowX: 'auto', width: '100%' }}>{children}</div>;
}

// --- Audit Logging Helper ---
async function logAction({ user_id, table_name, action, record_id }) {
  await supabase.from('audit_logs').insert([{ user_id, table_name, action, record_id }]);
}

// --- Login Page ---
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setError(error.message);

      if (data.user) {
        const { data: userData } = await supabase.from('users').select('*').eq('id', data.user.id).single();
        if (!userData) return setError('User not found or not assigned a role');
        onLogin(userData);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Health Center System</h1>
      <div style={styles.card}>
        <h2>Sign In</h2>
        {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column' }}>
          <input style={styles.input} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <input style={styles.input} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          <button style={styles.button} type="submit" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
        </form>
      </div>
    </div>
  );
}

// --- Tabs Component ---
function Tabs({ tabs, currentTab, setCurrentTab }) {
  return (
    <div style={styles.tabContainer}>
      {tabs.map(tab => (
        <button
          key={tab}
          style={styles.tabButton(tab === currentTab)}
          onClick={() => setCurrentTab(tab)}
        >
          {tab}
        </button>
      ))}
    </div>
  );
} 
// --- Messages Component ---
function Messages({ user }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [receiverRole, setReceiverRole] = useState('');

  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(`receiver_role.eq.${user.role},sender_id.eq.${user.id}`)
      .order('created_at', { ascending: false });
    setMessages(data || []);
  }

  useEffect(() => { fetchMessages(); }, []);

  async function sendMessage() {
    if (!newMessage || !receiverRole) return alert("Enter message and select receiver role");
    const { error } = await supabase.from('messages').insert([{ sender_id: user.id, receiver_role: receiverRole, content: newMessage }]);
    if (error) alert(error.message);
    else { setNewMessage(''); fetchMessages(); }
  }

  return (
    <div style={styles.card}>
      <h3>Send Message</h3>
      <select style={styles.input} value={receiverRole} onChange={e => setReceiverRole(e.target.value)}>
        <option value="">Select Receiver Role</option>
        {['nurse', 'radiologist', 'surgical'].filter(r => r !== user.role).map(r => <option key={r} value={r}>{r}</option>)}
      </select>
      <textarea style={styles.input} placeholder="Type message..." value={newMessage} onChange={e => setNewMessage(e.target.value)} />
      <button style={styles.button} onClick={sendMessage}>Send</button>

      <h3 style={{ marginTop: '15px' }}>Messages</h3>
      {messages.map(msg => (
        <div key={msg.id} style={{ border: '1px solid #ccc', marginBottom: 5, padding: 5, borderRadius: 4 }}>
          <b>{msg.sender_id === user.id ? 'You' : msg.sender_id}</b> → <i>{msg.receiver_role}</i><br/>
          {msg.content}<br/>
          <small>{new Date(msg.created_at).toLocaleString()}</small>
        </div>
      ))}
    </div>
  );
}

// --- Admin Dashboard ---
// --- Admin Dashboard ---
function AdminDashboard({ currentUser, logout }) {
  const [users, setUsers] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tab, setTab] = useState('Users');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [addingUser, setAddingUser] = useState(false);

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [receiverRole, setReceiverRole] = useState('');
  const [notification, setNotification] = useState(null); // Live notifications

  useEffect(() => {
    fetchData();

    // --- Realtime subscription ---
    const channel = supabase.channel('messages_channel');

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_role=eq.${currentUser.role}`
        },
        (payload) => {
          const msg = payload.new;
          setNotification(`New message from user ID ${msg.sender_id}`);
          setMessages(prev => [msg, ...prev]);
          setTimeout(() => setNotification(null), 5000);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  // --- Fetch all data ---
  async function fetchData() {
    const { data: usersData } = await supabase.from('users').select('*');
    setUsers(usersData || []);

    const { data: patientsData } = await supabase.from('patients').select('*');
    setPatients(patientsData || []);

    fetchMessages();
  }

  // --- Add new user ---
  async function addUser() {
    if (!name || !email || !password || !role) return alert('All fields required');
    setAddingUser(true);
    try {
      const { data: authUser, error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) return alert(authError.message);

      const { data, error } = await supabase.from('users').insert([{ id: authUser.user.id, name, email, role }]).select().single();
      if (error) alert(error.message);
      else setUsers([...users, data]);
    } finally {
      setAddingUser(false);
    }
  }

  // --- Delete user ---
  async function deleteUser(id) {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) alert(error.message);
    else setUsers(users.filter(u => u.id !== id));
  }

  // --- Fetch messages with sender name ---
  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('id, content, created_at, sender_id, receiver_role, users!sender_id(name)')
      .or(`receiver_role.eq.${currentUser.role},sender_id.eq.${currentUser.id}`)
      .order('created_at', { ascending: false });
    setMessages(data || []);
  }

  // --- Send message ---
  async function sendMessage() {
    if (!newMessage || !receiverRole) return alert("Enter message and select receiver role");
    const { error } = await supabase.from('messages').insert([{ sender_id: currentUser.id, receiver_role: receiverRole, content: newMessage }]);
    if (error) alert(error.message);
    else { setNewMessage(''); fetchMessages(); }
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Admin Dashboard</h1>
      <button style={styles.button} onClick={logout}>Logout</button>

      {notification && (
        <div style={{ backgroundColor: '#fffae6', padding: 10, marginTop: 10, borderRadius: 5 }}>
          {notification}
        </div>
      )}

      <Tabs tabs={['Users', 'Patients', 'Messages']} currentTab={tab} setCurrentTab={setTab} />

      {tab === 'Users' && (
        <div>
          <div style={styles.card}>
            <h3>Add User</h3>
            <input style={styles.input} placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
            <input style={styles.input} placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
            <input style={styles.input} placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
            <select style={styles.input} value={role} onChange={e => setRole(e.target.value)}>
              <option value="">Select Role</option>
              <option value="nurse">Nurse</option>
              <option value="radiologist">Radiologist</option>
              <option value="surgical">Surgical</option>
            </select>
            <button style={styles.button} onClick={addUser} disabled={addingUser}>
              {addingUser ? 'Adding...' : 'Add User'}
            </button>
          </div>

          <ResponsiveTable>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Role</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={styles.td}>{u.name}</td>
                    <td style={styles.td}>{u.email}</td>
                    <td style={styles.td}>{u.role}</td>
                    <td style={styles.td}>
                      <button style={styles.button} onClick={() => alert(`Update user ${u.id} clicked!`)}>Update</button>
                      <button style={styles.button} onClick={() => deleteUser(u.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResponsiveTable>
        </div>
      )}

      {tab === 'Patients' && (
        <ResponsiveTable>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Phone</th>
                <th style={styles.th}>Address</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p.id}>
                  <td style={styles.td}>{p.name}</td>
                  <td style={styles.td}>{p.phone}</td>
                  <td style={styles.td}>{p.address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      )}

      {tab === 'Messages' && (
        <div style={styles.card}>
          <h3>Send Message</h3>
          <select style={styles.input} value={receiverRole} onChange={e => setReceiverRole(e.target.value)}>
            <option value="">Select Receiver Role</option>
            {['nurse', 'radiologist', 'surgical'].filter(r => r !== currentUser.role).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea style={styles.input} placeholder="Type message..." value={newMessage} onChange={e => setNewMessage(e.target.value)} />
          <button style={styles.button} onClick={sendMessage}>Send</button>

          <h3 style={{ marginTop: '15px' }}>Messages</h3>
          {messages.map(msg => (
            <div key={msg.id} style={{ border: '1px solid #ccc', marginBottom: 5, padding: 5, borderRadius: 4 }}>
              <b>{msg.sender_id === currentUser.id ? 'You' : msg.users?.name || msg.sender_id}</b> → <i>{msg.receiver_role}</i><br/>
              {msg.content}<br/>
              <small>{new Date(msg.created_at).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


// --- Nurse Dashboard ---

function NurseDashboard({ currentUser, logout }) {
  const [patients, setPatients] = useState([]);
  const [tab, setTab] = useState('Add Patient');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [addingPatient, setAddingPatient] = useState(false);

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [receiverRole, setReceiverRole] = useState('');
  const [notification, setNotification] = useState(null);

  // --- Fetch patients and messages ---
  async function fetchPatients() {
    const { data } = await supabase.from('patients').select('*');
    setPatients(data || []);
    fetchMessages();
  }

  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('id, content, created_at, sender_id, receiver_role, users!sender_id(name)')
      .or(`receiver_role.eq.${currentUser.role},sender_id.eq.${currentUser.id}`)
      .order('created_at', { ascending: false });
    setMessages(data || []);
  }

  // --- Add patient ---
  async function addPatient() {
    if (!name || !phone) return alert('Name and phone required');
    setAddingPatient(true);
    try {
      const { data, error } = await supabase.from('patients').insert([{ name, phone, address }]);
      if (error) alert(error.message);
      else setPatients([...patients, data[0]]);
    } finally {
      setAddingPatient(false);
    }
  }

  // --- Delete patient ---
  async function deletePatient(id) {
    if (!window.confirm("Are you sure you want to delete this patient?")) return;
    const { error } = await supabase.from('patients').delete().eq('id', id);
    if (error) alert(error.message);
    else setPatients(patients.filter(p => p.id !== id));
  }

  // --- Send message ---
  async function sendMessage() {
    if (!newMessage || !receiverRole) return alert("Enter message and select receiver role");
    const { error } = await supabase.from('messages').insert([{ sender_id: currentUser.id, receiver_role: receiverRole, content: newMessage }]);
    if (error) alert(error.message);
    else { setNewMessage(''); fetchMessages(); }
  }

  // --- Realtime subscription ---
  useEffect(() => {
    fetchPatients();

    const channel = supabase.channel('messages_channel');
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_role=eq.${currentUser.role}`
        },
        (payload) => {
          const msg = payload.new;
          setNotification(`New message from user ID ${msg.sender_id}`);
          setMessages(prev => [msg, ...prev]);
          setTimeout(() => setNotification(null), 5000);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Nurse Dashboard</h1>
      <button style={styles.button} onClick={logout}>Logout</button>

      {notification && (
        <div style={{ backgroundColor: '#fffae6', padding: 10, marginTop: 10, borderRadius: 5 }}>
          {notification}
        </div>
      )}

      <Tabs tabs={['Add Patient', 'All Patients', 'Messages']} currentTab={tab} setCurrentTab={setTab} />

      {tab === 'Add Patient' && (
        <div style={styles.card}>
          <input style={styles.input} placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
          <input style={styles.input} placeholder="Phone" value={phone} onChange={e => setPhone(e.target.value)} />
          <input style={styles.input} placeholder="Address" value={address} onChange={e => setAddress(e.target.value)} />
          <button style={styles.button} onClick={addPatient} disabled={addingPatient}>
            {addingPatient ? 'Adding...' : 'Add Patient'}
          </button>
        </div>
      )}

      {tab === 'All Patients' && (
        <ResponsiveTable>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Phone</th>
                <th style={styles.th}>Address</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p.id}>
                  <td style={styles.td}>{p.name}</td>
                  <td style={styles.td}>{p.phone}</td>
                  <td style={styles.td}>{p.address}</td>
                  <td style={styles.td}>
                    <button style={styles.button} onClick={() => alert(`Update patient ${p.id} clicked!`)}>Update</button>
                    <button style={styles.button} onClick={() => deletePatient(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      )}

      {tab === 'Messages' && (
        <div style={styles.card}>
          <h3>Send Message</h3>
          <select style={styles.input} value={receiverRole} onChange={e => setReceiverRole(e.target.value)}>
            <option value="">Select Receiver Role</option>
            {['radiologist', 'surgical'].filter(r => r !== currentUser.role).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea style={styles.input} placeholder="Type message..." value={newMessage} onChange={e => setNewMessage(e.target.value)} />
          <button style={styles.button} onClick={sendMessage}>Send</button>

          <h3 style={{ marginTop: '15px' }}>Messages</h3>
          {messages.map(msg => (
            <div key={msg.id} style={{ border: '1px solid #ccc', marginBottom: 5, padding: 5, borderRadius: 4 }}>
              <b>{msg.sender_id === currentUser.id ? 'You' : msg.users?.name || msg.sender_id}</b> → <i>{msg.receiver_role}</i><br/>
              {msg.content}<br/>
              <small>{new Date(msg.created_at).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Radiologist Dashboard ---


function RadiologistDashboard({ currentUser, logout }) {
  const [patients, setPatients] = useState([]);
  const [scans, setScans] = useState([]);
  const [tab, setTab] = useState('Upload Scan');
  const [fileName, setFileName] = useState('');
  const [report, setReport] = useState('');
  const [patientId, setPatientId] = useState('');
  const [file, setFile] = useState(null);
  const [uploadingScan, setUploadingScan] = useState(false);

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [receiverRole, setReceiverRole] = useState('');
  const [notification, setNotification] = useState(null);

  // --- Fetch patients, scans, and messages ---
  async function fetchData() {
    const { data: patientsData } = await supabase.from('patients').select('*');
    setPatients(patientsData || []);

    const { data: scansData } = await supabase.from('radiology').select('*');
    setScans(scansData || []);

    fetchMessages();
  }

  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('id, content, created_at, sender_id, receiver_role, users!sender_id(name)')
      .or(`receiver_role.eq.${currentUser.role},sender_id.eq.${currentUser.id}`)
      .order('created_at', { ascending: false });
    setMessages(data || []);
  }

  // --- File selection ---
  function handleFileChange(e) {
    setFile(e.target.files[0]);
  }

  // --- Upload scan ---
  async function uploadScan() {
    if (!fileName || !report || !patientId || !file) return alert('All fields and file are required');

    setUploadingScan(true);
    try {
      const filePath = `${currentUser.id}/${Date.now()}_${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage.from('scans').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('scans').getPublicUrl(filePath);
      if (!publicUrlData?.publicUrl) throw new Error('Failed to get public URL');

      const { data, error } = await supabase.from('radiology').insert([{
        file_name: fileName,
        patient_id: patientId,
        uploaded_by: currentUser.id,
        report,
        file_url: publicUrlData.publicUrl
      }]).select();

      if (error) throw error;

      if (data && data.length > 0) {
        setScans([...scans, data[0]]);
        setFileName('');
        setReport('');
        setPatientId('');
        setFile(null);
        alert('Scan uploaded successfully!');
      } else {
        alert('Failed to insert scan record.');
      }
    } catch (err) {
      alert(`Error uploading scan: ${err.message}`);
      console.error(err);
    } finally {
      setUploadingScan(false);
    }
  }

  async function deleteScan(id) {
    if (!window.confirm("Are you sure you want to delete this scan?")) return;
    const { error } = await supabase.from('radiology').delete().eq('id', id);
    if (error) alert(error.message);
    else setScans(scans.filter(s => s.id !== id));
  }

  // --- Send message ---
  async function sendMessage() {
    if (!newMessage || !receiverRole) return alert("Enter message and select receiver role");
    const { error } = await supabase.from('messages').insert([{ sender_id: currentUser.id, receiver_role: receiverRole, content: newMessage }]);
    if (error) alert(error.message);
    else { setNewMessage(''); fetchMessages(); }
  }

  // --- Realtime subscription for messages ---
  useEffect(() => {
    fetchData();

    const channel = supabase.channel('messages_channel');
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `receiver_role=eq.${currentUser.role}`
      },
      (payload) => {
        const msg = payload.new;
        setNotification(`New message from user ID ${msg.sender_id}`);
        setMessages(prev => [msg, ...prev]);
        setTimeout(() => setNotification(null), 5000);
      }
    ).subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Radiologist Dashboard</h1>
      <button style={styles.button} onClick={logout}>Logout</button>

      {notification && (
        <div style={{ backgroundColor: '#fffae6', padding: 10, marginTop: 10, borderRadius: 5 }}>
          {notification}
        </div>
      )}

      <Tabs tabs={['Upload Scan', 'All Scans', 'Messages']} currentTab={tab} setCurrentTab={setTab} />

      {tab === 'Upload Scan' && (
        <div style={styles.card}>
          <select style={styles.input} value={patientId} onChange={e => setPatientId(e.target.value)}>
            <option value="">Select Patient</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input style={styles.input} placeholder="File Name" value={fileName} onChange={e => setFileName(e.target.value)} />
          <textarea style={styles.input} placeholder="Report" value={report} onChange={e => setReport(e.target.value)} />
          <input style={styles.input} type="file" onChange={handleFileChange} />
          <button style={styles.button} onClick={uploadScan} disabled={uploadingScan}>
            {uploadingScan ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      )}

      {tab === 'All Scans' && (
        <ResponsiveTable>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>File</th>
                <th style={styles.th}>Patient</th>
                <th style={styles.th}>Report</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {scans.map(s => (
                <tr key={s.id}>
                  <td style={styles.td}>
                    <a href={s.file_url} target="_blank" rel="noopener noreferrer">{s.file_name}</a>
                  </td>
                  <td style={styles.td}>{patients.find(p => p.id === s.patient_id)?.name}</td>
                  <td style={styles.td}>{s.report}</td>
                  <td style={styles.td}>
                    <button style={styles.button} onClick={() => alert(`Update scan ${s.id} clicked!`)}>Update</button>
                    <button style={styles.button} onClick={() => deleteScan(s.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      )}

      {tab === 'Messages' && (
        <div style={styles.card}>
          <h3>Send Message</h3>
          <select style={styles.input} value={receiverRole} onChange={e => setReceiverRole(e.target.value)}>
            <option value="">Select Receiver Role</option>
            {['nurse', 'surgical'].filter(r => r !== currentUser.role).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea style={styles.input} placeholder="Type message..." value={newMessage} onChange={e => setNewMessage(e.target.value)} />
          <button style={styles.button} onClick={sendMessage}>Send</button>

          <h3 style={{ marginTop: '15px' }}>Messages</h3>
          {messages.map(msg => (
            <div key={msg.id} style={{ border: '1px solid #ccc', marginBottom: 5, padding: 5, borderRadius: 4 }}>
              <b>{msg.sender_id === currentUser.id ? 'You' : msg.users?.name || msg.sender_id}</b> → <i>{msg.receiver_role}</i><br/>
              {msg.content}<br/>
              <small>{new Date(msg.created_at).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Surgical Dashboard ---


function SurgicalDashboard({ currentUser, logout }) {
  const [patients, setPatients] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [tab, setTab] = useState('Add Prescription');
  const [patientId, setPatientId] = useState('');
  const [text, setText] = useState('');
  const [addingPrescription, setAddingPrescription] = useState(false);

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [receiverRole, setReceiverRole] = useState('');
  const [notification, setNotification] = useState(null);

  // --- Fetch data ---
  async function fetchData() {
    const { data: patientsData } = await supabase.from('patients').select('*');
    setPatients(patientsData || []);

    const { data: prescData } = await supabase.from('prescriptions').select('*');
    setPrescriptions(prescData || []);

    fetchMessages();
  }

  async function addPrescription() {
    if (!patientId || !text) return alert('All fields required');
    setAddingPrescription(true);
    try {
      const { data } = await supabase.from('prescriptions').insert([{ patient_id: patientId, text, added_by: currentUser.id }]).select();
      setPrescriptions([...prescriptions, data[0]]);
      setText('');
      setPatientId('');
    } finally {
      setAddingPrescription(false);
    }
  }

  async function deletePrescription(id) {
    if (!window.confirm("Are you sure you want to delete this prescription?")) return;
    const { error } = await supabase.from('prescriptions').delete().eq('id', id);
    if (error) alert(error.message);
    else setPrescriptions(prescriptions.filter(p => p.id !== id));
  }

  // --- Messaging ---
  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('id, content, created_at, sender_id, receiver_role, users!sender_id(name)')
      .or(`receiver_role.eq.${currentUser.role},sender_id.eq.${currentUser.id}`)
      .order('created_at', { ascending: false });
    setMessages(data || []);
  }

  async function sendMessage() {
    if (!newMessage || !receiverRole) return alert("Enter message and select receiver role");
    const { error } = await supabase.from('messages').insert([{ sender_id: currentUser.id, receiver_role: receiverRole, content: newMessage }]);
    if (error) alert(error.message);
    else { setNewMessage(''); fetchMessages(); }
  }

  // --- Realtime messages ---
  useEffect(() => {
    fetchData();

    const channel = supabase.channel('messages_channel');
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `receiver_role=eq.${currentUser.role}`
      },
      (payload) => {
        const msg = payload.new;
        setNotification(`New message from user ID ${msg.sender_id}`);
        setMessages(prev => [msg, ...prev]);
        setTimeout(() => setNotification(null), 5000);
      }
    ).subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Surgical Dashboard</h1>
      <button style={styles.button} onClick={logout}>Logout</button>

      {notification && (
        <div style={{ backgroundColor: '#fffae6', padding: 10, marginTop: 10, borderRadius: 5 }}>
          {notification}
        </div>
      )}

      <Tabs tabs={['Add Prescription', 'All Prescriptions', 'Messages']} currentTab={tab} setCurrentTab={setTab} />

      {tab === 'Add Prescription' && (
        <div style={styles.card}>
          <select style={styles.input} value={patientId} onChange={e => setPatientId(e.target.value)}>
            <option value="">Select Patient</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <textarea style={styles.input} placeholder="Prescription Text" value={text} onChange={e => setText(e.target.value)} />
          <button style={styles.button} onClick={addPrescription} disabled={addingPrescription}>
            {addingPrescription ? 'Adding...' : 'Add'}
          </button>
        </div>
      )}

      {tab === 'All Prescriptions' && (
        <ResponsiveTable>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Patient</th>
                <th style={styles.th}>Prescription</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.map(p => (
                <tr key={p.id}>
                  <td style={styles.td}>{patients.find(pt => pt.id === p.patient_id)?.name}</td>
                  <td style={styles.td}>{p.text}</td>
                  <td style={styles.td}>
                    <button style={styles.button} onClick={() => alert(`Update prescription ${p.id} clicked!`)}>Update</button>
                    <button style={styles.button} onClick={() => deletePrescription(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      )}

      {tab === 'Messages' && (
        <div style={styles.card}>
          <h3>Send Message</h3>
          <select style={styles.input} value={receiverRole} onChange={e => setReceiverRole(e.target.value)}>
            <option value="">Select Receiver Role</option>
            {['nurse', 'radiologist'].filter(r => r !== currentUser.role).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea style={styles.input} placeholder="Type message..." value={newMessage} onChange={e => setNewMessage(e.target.value)} />
          <button style={styles.button} onClick={sendMessage}>Send</button>

          <h3 style={{ marginTop: '15px' }}>Messages</h3>
          {messages.map(msg => (
            <div key={msg.id} style={{ border: '1px solid #ccc', marginBottom: 5, padding: 5, borderRadius: 4 }}>
              <b>{msg.sender_id === currentUser.id ? 'You' : msg.users?.name || msg.sender_id}</b> → <i>{msg.receiver_role}</i><br/>
              {msg.content}<br/>
              <small>{new Date(msg.created_at).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Main App ---
export default function App() {
  const [user, setUser] = useState(null);

  function logout() {
    supabase.auth.signOut();
    setUser(null);
  }

  if (!user) return <LoginPage onLogin={setUser} />;

  switch (user.role) {
    case 'admin':
      return <AdminDashboard currentUser={user} logout={logout} />;
    case 'nurse':
      return <NurseDashboard currentUser={user} logout={logout} />;
    case 'radiologist':
      return <RadiologistDashboard currentUser={user} logout={logout} />;
    case 'surgical':
      return <SurgicalDashboard currentUser={user} logout={logout} />;
    default:
      return <div>Role not recognized</div>;
  }
}
