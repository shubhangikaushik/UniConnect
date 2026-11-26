import React,{useEffect,useState}from"react";
import{api}from"./api";import{cacheGet,cacheSet,queueAction,queueList,queueDelete}from"./db";
const uid=()=>`${Date.now()}-${Math.random().toString(36).slice(2)}`;
let syncing = false;
export default function App(){
 const [user,setUser]=useState(()=>{const s=localStorage.getItem("uc_user");return s?JSON.parse(s):null});
 const [tab,setTab]=useState("Feed"),[posts,setPosts]=useState([]),[people,setPeople]=useState([]),[pending,setPending]=useState([]),[draft,setDraft]=useState(""),[comment,setComment]=useState({}),[message,setMessage]=useState(""),[selected,setSelected]=useState(null),[messages,setMessages]=useState([]),[online,setOnline]=useState(navigator.onLine),[notice,setNotice]=useState(""),
[search,setSearch]=useState(""),
[studentSearch,setStudentSearch]=useState(""),
[notices,setNotices]=useState([]);
 const flash=t=>{setNotice(t);setTimeout(()=>setNotice(""),3500)};
 const saveUser=u=>{setUser(u);localStorage.setItem("uc_user",JSON.stringify(u));};
 async function loadFeed(){try{const p=await api("/posts");setPosts(p);await cacheSet("posts",p);}catch{const p=await cacheGet("posts");if(p)setPosts(p);}}
 async function loadPeople(){try{setPeople(await api("/users"));}catch{}}
 const filteredPosts=posts.filter(p=>
  p.text?.toLowerCase().includes(search.toLowerCase()) ||
  p.author?.name?.toLowerCase().includes(search.toLowerCase())
);

const filteredPeople = people.filter(p =>
  p.name?.toLowerCase().includes(studentSearch.toLowerCase().trim()) ||
  p.department?.toLowerCase().includes(studentSearch.toLowerCase().trim())
);
 async function loadPending(){try{setPending(await api("/users/pending"));}catch{}}
 async function loadNotices(){try{setNotices(await api("/notices"));}catch(e){flash(e.message);}}
 async function createNotice(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  try{
   await api("/notices",{method:"POST",body:JSON.stringify({title:fd.get("title"),description:fd.get("description")})});
   e.target.reset();
   await loadNotices();
   flash("Notice published successfully.");
  }catch(e){flash(e.message);}
 }
 async function deleteNotice(id){
  if(!window.confirm("Are you sure you want to delete this notice?"))return;
  try{
   await api("/notices/"+id,{method:"DELETE"});
   await loadNotices();
   flash("Notice deleted.");
  }catch(e){flash(e.message);}
 }
async function syncQueue() {
  if (!navigator.onLine || !user || syncing) return;

  syncing = true;

  try {
    const items = await queueList();

    for (const item of items) {
      try {
        if (item.type === "post") {
          await api("/posts", {
            method: "POST",
            body: JSON.stringify({
              text: item.text,
              clientActionId: item.clientActionId || `queued-${item.id}`
            })
          });
        }
        else if (item.type === "like") {
          await api(`/posts/${item.postId}/like`, {
            method: "POST",
            body: "{}"
          });
        }
        else if (item.type === "comment") {
          await api(`/posts/${item.postId}/comments`, {
            method: "POST",
            body: JSON.stringify({
              text: item.text,
              clientActionId: item.clientActionId || `queued-${item.id}`
            })
          });
        }
        else {
          continue;
        }

        await queueDelete(item.id);

      } catch (error) {
        console.error("Queue sync failed:", error);
        break;
      }
    }

    if (items.length) {
      await loadFeed();
    }

  } catch (error) {
    console.error("Queue processing failed:", error);
  } finally {
    syncing = false;
  }
}
 useEffect(()=>{const on=()=>{setOnline(navigator.onLine);if(navigator.onLine){syncQueue();loadFeed();}};window.addEventListener("online",on);window.addEventListener("offline",on);return()=>{window.removeEventListener("online",on);window.removeEventListener("offline",on);};},[user]);
 useEffect(()=>{if(user){loadFeed();loadPeople();loadNotices();if(user.role==="admin")loadPending();syncQueue();}},[user]);
 async function submitAuth(e){e.preventDefault();const fd=new FormData(e.target);const mode=fd.get("mode");try{const result=await api(`/auth/${mode}`,{method:"POST",body:JSON.stringify({name:fd.get("name"),email:fd.get("email"),password:fd.get("password"),department:fd.get("department"),year:fd.get("year")})});if(mode==="register"){flash(result.message);e.target.reset();}else{localStorage.setItem("uc_token",result.token);saveUser(result.user);}}catch(err){flash(err.message);}}
 function logout(){localStorage.removeItem("uc_token");localStorage.removeItem("uc_user");setUser(null);setPosts([]);}
 async function createPost(e){e.preventDefault();if(!draft.trim())return;const text=draft.trim();setDraft("");if(!navigator.onLine){await queueAction({type:"post",text,clientActionId:uid()});flash("Post saved offline and queued for sync.");return;}try{await api("/posts",{method:"POST",body:JSON.stringify({text,clientActionId:uid()})});loadFeed();}catch{await queueAction({type:"post",text,clientActionId:uid()});flash("Post queued for sync.");}}
 async function like(p){if(!navigator.onLine){await queueAction({type:"like",postId:p._id});flash("Like queued while offline.");return;}try{await api(`/posts/${p._id}/like`,{method:"POST",body:"{}"});loadFeed();}catch{flash("Could not like post.");}}
 async function addComment(e, id) {
  e.preventDefault();

  const text = comment[id]?.trim();
  if (!text) return;

  setComment({ ...comment, [id]: "" });

  const clientActionId = uid();

  if (!navigator.onLine) {
    await queueAction({
      type: "comment",
      postId: id,
      text,
      clientActionId
    });

    flash("Comment saved offline and queued for sync.");
    return;
  }

  try {
    await api(`/posts/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ text, clientActionId })
    });

    await loadFeed();
  } catch (error) {
    await queueAction({
      type: "comment",
      postId: id,
      text,
      clientActionId
    });

    flash("Comment queued for sync.");
  }
}
 async function connect(p){try{await api(`/users/${p.id}/connect`,{method:"POST",body:"{}"});loadPeople();flash("Connection updated.");}catch(e){flash(e.message);}}
 async function approve(p,status="approved"){try{await api(`/users/${p.id}/approve`,{method:"PATCH",body:JSON.stringify({status})});loadPending();flash(`Student ${status}.`);}catch(e){flash(e.message);}}
 async function openChat(p){setSelected(p);setTab("Messages");try{setMessages(await api(`/messages/${p.id}`));}catch{setMessages([]);}}
 async function sendMessage(e){e.preventDefault();if(!message.trim()||!selected)return;try{const m=await api(`/messages/${selected.id}`,{method:"POST",body:JSON.stringify({text:message})});setMessages([...messages,m]);setMessage("");}catch(e){flash(e.message);}}
 if(!user)return <Auth onSubmit={submitAuth} notice={notice}/>;
 return <div className="app"><header><div className="brand"><span className="logo">U</span><div><b>UniConnect</b><small>your campus, connected</small></div></div><div className="header-right"><span className={online?"status":"status offline"}>{online?"● Online":"● Offline"}</span><span className="avatar">{user.name?.[0]}</span><button className="ghost" onClick={logout}>Logout</button></div></header>
 <div className="layout"><aside><div className="profile-mini"><div className="avatar big">{user.name?.[0]}</div><b>{user.name}</b><small>{user.department} · {user.year}</small><span className="pill">{user.role}</span></div>{["Feed","Notice Board","Students","Messages","Profile",...(user.role==="admin"?["Admin"]:[])].map(t=><button key={t} className={tab===t?"nav active":"nav"} onClick={()=>setTab(t)}>{({Feed:"⌂","Notice Board":"▤",Students:"♙",Messages:"✉",Profile:"⚙",Admin:"✓"})[t]}　{t}</button>)}<p className="side-note">Offline-first campus community</p></aside>
 <main>{notice&&<div className="notice">{notice}</div>}
 {tab==="Feed"&&<><div className="page-title"><div><h1>Campus Feed</h1><p>What's happening around your campus?</p></div><span className="pill">{posts.length} posts</span></div><div className="search-box">
  <input
    value={search}
    onChange={e=>setSearch(e.target.value)}
    placeholder="Search posts or students..."
  />
  {search&&<button type="button" onClick={()=>setSearch("")}>✕</button>}
</div><form className="composer" onSubmit={createPost}><div className="avatar">{user.name?.[0]}</div><div className="compose-body"><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Share something with your campus…" rows="3"/><div className="compose-footer"><small>{online?"Your post will publish immediately":"Offline: your post will sync when connected"}</small><button className="primary">Publish post</button></div></div></form>{filteredPosts.map(p=><article className="post" key={p._id}><div className="post-head"><div className="avatar">{p.author?.name?.[0]||"S"}</div><div><b>{p.author?.name||"Student"}</b><small>{p.author?.department||"Campus"} · {new Date(p.createdAt).toLocaleString()}</small></div></div><p className="post-text">{p.text}</p><div className="post-actions"><button onClick={()=>like(p)}>♡ {p.likes?.length||0} Likes</button><span>💬 {p.comments?.length||0} Comments</span></div><div className="comments">{(p.comments||[]).map((c,i)=><p key={i}><b>{c.author?.name||"Student"}</b> {c.text}</p>)}</div><form className="comment-form" onSubmit={e=>addComment(e,p._id)}><input value={comment[p._id]||""} onChange={e=>setComment({...comment,[p._id]:e.target.value})} placeholder="Write a comment…"/><button>Comment</button></form></article>)}</>}
 {tab==="Notice Board"&&<>
 <div className="page-title">
  <div><h1>Notice Board</h1><p>Important campus announcements and updates.</p></div>
  <span className="pill">{notices.length} notices</span>
 </div>
 {user.role==="admin"&&
  <form className="composer" onSubmit={createNotice}>
   <div className="compose-body">
    <h3>Publish a new notice</h3>
    <input name="title" placeholder="Notice title" maxLength="150" required style={{width:"100%",padding:"12px",border:"1px solid #e6e7ef",borderRadius:"9px",marginBottom:"12px"}}/>
    <textarea name="description" placeholder="Write your announcement here..." rows="4" maxLength="3000" required style={{width:"100%",border:"1px solid #e6e7ef",borderRadius:"9px",padding:"12px"}}/>
    <div className="compose-footer">
     <small>Visible to all approved students</small>
     <button className="primary">Publish notice</button>
    </div>
   </div>
  </form>
 }
 {notices.map(n=><article className="post" key={n._id}>
  <div className="post-head">
   <div className="avatar">📢</div>
   <div><b>{n.author?.name||"Admin"}</b><small>{new Date(n.createdAt).toLocaleString()}</small></div>
  </div>
  <h3>{n.title}</h3>
  <p className="post-text">{n.description}</p>
  {user.role==="admin"&&<button className="danger" onClick={()=>deleteNotice(n._id)}>Delete notice</button>}
 </article>)}
 {!notices.length&&<div className="empty">No notices have been published yet.</div>}
 </>}
 {tab==="Students"&&<>
  <div className="page-title">
    <div>
      <h1>Students</h1>
      <p>Discover your campus community</p>
    </div>
  </div>

  <div className="search-box">
    <input
      value={studentSearch}
      onChange={e=>setStudentSearch(e.target.value)}
      placeholder="Search students by name or department..."
    />
    {studentSearch && (
      <button
        type="button"
        onClick={()=>setStudentSearch("")}
      >
        ✕
      </button>
    )}
  </div>

  <div className="people-grid">
    {filteredPeople.map(p=>
      <div className="person" key={p.id}>
        <div className="avatar big">{p.name[0]}</div>
        <b>{p.name}</b>
        <small>{p.department} · {p.year}</small>
        <p>{p.bio||"Student at UniConnect"}</p>
        <div className="person-actions">
          <button className="primary" onClick={()=>connect(p)}>
            Connect
          </button>
          <button onClick={()=>openChat(p)}>
            Message
          </button>
        </div>
      </div>
    )}
  </div>

  {!filteredPeople.length&&(
    <div className="empty">
      {studentSearch ? "No students found." : "No students available yet."}
    </div>
  )}
</>}
 {tab==="Messages"&&<div className="messages-page"><div className="page-title"><div><h1>Messages</h1><p>Choose a student from the Students tab to chat.</p></div></div>{selected?<><div className="chat-head"><div className="avatar">{selected.name[0]}</div><b>{selected.name}</b></div><div className="chat-body">{messages.map((m,i)=><div key={i} className={`bubble ${String(m.sender?.id||m.sender?._id||m.sender)===String(user.id)?"mine":""}`}>{m.text}</div>)}</div><form className="comment-form" onSubmit={sendMessage}><input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write a message…"/><button className="primary">Send</button></form></>:<div className="empty">No conversation selected yet.</div>}</div>}
 {tab==="Profile"&&<Profile user={user} onSave={async data=>{try{const r=await api("/users",{method:"PUT",body:JSON.stringify(data)});saveUser(r.user);flash("Profile updated.");}catch(e){flash(e.message);}}}/>}
 {tab==="Admin"&&user.role==="admin"&&<><div className="page-title"><div><h1>Verification desk</h1><p>Review pending student registrations</p></div><span className="pill">{pending.length} pending</span></div>{pending.map(p=><div className="pending" key={p.id}><div className="avatar">{p.name[0]}</div><div className="pending-info"><b>{p.name}</b><small>{p.email} · {p.department} · {p.year}</small></div><button className="primary" onClick={()=>approve(p)}>Approve</button><button className="danger" onClick={()=>approve(p,"rejected")}>Reject</button></div>)}{!pending.length&&<div className="empty">No pending registrations.</div>}</>}
 </main></div><footer>UniConnect · Offline-first campus social network <span>{online?"Connected":"Changes will sync when online"}</span></footer></div>;
}
function Auth({onSubmit,notice}){const [mode,setMode]=useState("login");return <div className="auth-page"><div className="auth-left"><div className="brand"><span className="logo">U</span><div><b>UniConnect</b><small>your campus, connected</small></div></div><div className="hero"><span className="hero-tag">✦ CAMPUS COMMUNITY</span><h1>College life,<br/><em>all in one place.</em></h1><p>Connect with classmates, share moments, and stay in the loop — even when the internet isn't.</p><div className="hero-cards"><div>📣 <b>Campus feed</b><small>Stories, posts & updates</small></div><div>🤝 <b>Find your people</b><small>Meet students across campus</small></div><div>📶 <b>Works offline</b><small>Catch up whenever, wherever</small></div></div></div></div><div className="auth-right"><form className="auth-card" onSubmit={onSubmit}><h2>{mode==="login"?"Welcome back":"Join your campus"}</h2><p>{mode==="login"?"Sign in to your UniConnect account":"Create an account to get started"}</p><input type="hidden" name="mode" value={mode}/>{mode==="register"&&<><label>Full name</label><input name="name" placeholder="Your name" required/><label>Department</label><select name="department"><option>CSE</option><option>IT</option><option>ECE</option><option>Mechanical</option><option>Electrical</option><option>Other</option></select><label>Year</label><select name="year"><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select></>}<label>Email address</label><input name="email" type="email" placeholder="you@college.edu" required/><label>Password</label><input name="password" type="password" minLength="8" placeholder="At least 8 characters" required/><button className="primary full">{mode==="login"?"Sign in":"Create account"}</button>{notice&&<div className="notice">{notice}</div>}<div className="switch">{mode==="login"?"New to UniConnect?":"Already have an account?"} <button type="button" onClick={()=>setMode(mode==="login"?"register":"login")}>{mode==="login"?"Create account":"Sign in"}</button></div><small className="auth-note">New student accounts require administrator approval.</small></form></div></div>}
function Profile({user,onSave}){const [name,setName]=useState(user.name),[department,setDepartment]=useState(user.department||""),[year,setYear]=useState(user.year||""),[bio,setBio]=useState(user.bio||"");return <div className="profile-page"><div className="page-title"><div><h1>Your Profile</h1><p>Tell your campus a little about yourself</p></div></div><form className="profile-form" onSubmit={e=>{e.preventDefault();onSave({name,department,year,bio});}}><div className="avatar big">{name[0]}</div><label>Full name</label><input value={name} onChange={e=>setName(e.target.value)} required/><label>Department</label><input value={department} onChange={e=>setDepartment(e.target.value)}/><label>Year</label><input value={year} onChange={e=>setYear(e.target.value)}/><label>Bio</label><textarea value={bio} onChange={e=>setBio(e.target.value)} rows="4"/><button className="primary">Save profile</button></form></div>}
