const API = import.meta.env.VITE_API_URL;
export async function getServiceById(id){const r=await fetch(`${API}/api/services/${id}`);const d=await r.json();if(!r.ok)throw new Error(d?.error||"Failed to load service");return d;}
export async function getServiceResources(id){const r=await fetch(`${API}/api/services/${id}/resources`);const d=await r.json();if(!r.ok)throw new Error(d?.error||"Failed to load resources");return d;}
export async function getServiceMetrics(id){const r=await fetch(`${API}/api/services/${id}/metrics`);const d=await r.json();if(!r.ok)throw new Error(d?.error||"Failed to load metrics");return d;}
export async function uploadDocument(file){
  const formData = new FormData();
  formData.append('file', file);
  const r = await fetch(`${API}/api/uploads`, {
    method: "POST",
    body: formData
  });
  const d = await r.json();
  if(!r.ok) throw new Error(d?.error || "Upload failed");
  return { 
    url: d.url, 
    fileName: d.fileName, 
    fileType: d.fileType 
  };
}