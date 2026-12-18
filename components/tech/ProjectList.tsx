'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FolderGit2, Calendar, GitBranch, Code, ExternalLink, Plus, X, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  repoUrl: string | null;
  createdAt: string;
  _count: {
    tasks: number;
    bugs: number;
  };
};

export default function ProjectList() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProject, setNewProject] = useState({ id: '', name: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/tech/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (error) {
      toast.error('Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name) return toast.error('Project name is required');
    
    setIsSubmitting(true);
    try {
      const isEditing = !!newProject.id;
      const url = isEditing ? `/api/tech/projects/${newProject.id}` : '/api/tech/projects';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProject.name, description: newProject.description })
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(isEditing ? 'Project updated' : 'Project created');
      setNewProject({ id: '', name: '', description: '' });
      setIsModalOpen(false);
      fetchProjects();
    } catch (error) {
      toast.error('Failed to save project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project? This will also delete all associated tasks and bugs.')) return;
    
    try {
      const res = await fetch(`/api/tech/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Project deleted');
      fetchProjects();
    } catch (error) {
      toast.error('Failed to delete project');
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Projects...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-slate-800 hidden md:block">Active Projects</h3>
        <button onClick={() => { setNewProject({ id: '', name: '', description: '' }); setIsModalOpen(true); }} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors ml-auto">
          <Plus size={16} />
          New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 py-12 text-center bg-white w-full col-span-full">
          <FolderGit2 className="mb-2 h-10 w-10 text-gray-400" />
          <h3 className="text-lg font-medium text-gray-900">No Projects</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by creating a new software project.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects.map((project) => (
        <div key={project.id} className="group flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden transition-all hover:shadow-md hover:border-blue-300">
          <div className="p-5 flex-1">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FolderGit2 className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 pr-8">{project.name}</h3>
                  <div className="flex items-center text-xs text-gray-500 mt-0.5">
                    <Calendar className="mr-1 h-3 w-3" />
                    Created {new Date(project.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button onClick={() => { setNewProject({ id: project.id, name: project.name, description: project.description || '' }); setIsModalOpen(true); }} className="text-gray-400 hover:text-blue-600 transition-colors">
                  <Edit2 className="h-4 w-4" />
                </button>
                <button onClick={() => handleDeleteProject(project.id)} className="text-gray-400 hover:text-red-600 transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <p className="mt-4 text-sm text-gray-600 line-clamp-2 min-h-[40px]">
              {project.description || 'No description provided.'}
            </p>

            {project.repoUrl && (
              <a 
                href={project.repoUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                <Code className="mr-1.5 h-4 w-4" /> 
                Repository 
                <ExternalLink className="ml-1 h-3 w-3" />
              </a>
            )}
          </div>
          
          <div className="flex border-t border-gray-100 bg-gray-50 p-4 justify-between items-center">
            <div className="flex items-center gap-4 text-sm text-gray-600 font-medium">
              <div className="flex items-center">
                <GitBranch className="mr-1.5 h-4 w-4 text-gray-400" />
                {project._count?.tasks || 0} Tasks
              </div>
              <div className="flex items-center">
                <GitBranch className="mr-1.5 h-4 w-4 text-gray-400" />
                {project._count?.bugs || 0} Bugs
              </div>
            </div>
            
            <Link 
              href={`/crm/tech/sprint-view?project=${project.id}`}
              className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
            >
              View Board &rarr;
            </Link>
          </div>
        </div>
      ))}
        </div>
      )}
      
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-xl font-semibold text-slate-800">{newProject.id ? 'Edit Project' : 'Create New Project'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="e.g. Website Redesign"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none h-24 resize-none"
                  placeholder="Brief description of the project..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50">
                  {isSubmitting ? 'Saving...' : (newProject.id ? 'Save Changes' : 'Create Project')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
