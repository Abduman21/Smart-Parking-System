import { useState, useEffect } from 'react';
import { supabase, Job, EmployerProfile } from '../../lib/supabase';
import { Search, MapPin, Briefcase, Clock, Bookmark, BookmarkCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type JobWithEmployer = Job & {
  employer_profiles: EmployerProfile;
};

export const JobSearch = () => {
  const [jobs, setJobs] = useState<JobWithEmployer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [savedJobs, setSavedJobs] = useState<Set<string>>(new Set());
  const { user } = useAuth();

  useEffect(() => {
    fetchJobs();
    if (user) {
      fetchSavedJobs();
    }
  }, [user]);

  const fetchJobs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('jobs')
      .select(`
        *,
        employer_profiles!inner(*)
      `)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching jobs:', error);
    } else {
      setJobs(data as JobWithEmployer[] || []);
    }
    setLoading(false);
  };

  const fetchSavedJobs = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('saved_jobs')
      .select('job_id')
      .eq('job_seeker_id', user.id);

    if (error) {
      console.error('Error fetching saved jobs:', error);
    } else {
      setSavedJobs(new Set(data?.map(item => item.job_id) || []));
    }
  };

  const toggleSaveJob = async (jobId: string) => {
    if (!user) return;

    if (savedJobs.has(jobId)) {
      const { error } = await supabase
        .from('saved_jobs')
        .delete()
        .eq('job_id', jobId)
        .eq('job_seeker_id', user.id);

      if (!error) {
        setSavedJobs(prev => {
          const newSet = new Set(prev);
          newSet.delete(jobId);
          return newSet;
        });
      }
    } else {
      const { error } = await supabase
        .from('saved_jobs')
        .insert({
          job_id: jobId,
          job_seeker_id: user.id,
        });

      if (!error) {
        setSavedJobs(prev => new Set(prev).add(jobId));
      }
    }
  };

  const filteredJobs = jobs.filter(job =>
    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.employer_profiles.company_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">Find Your Dream Job</h1>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search jobs by title, company, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-lg"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading jobs...</p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Briefcase className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">No jobs found</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredJobs.map((job) => (
            <div key={job.id} className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow p-6 relative">
              <button
                onClick={() => toggleSaveJob(job.id)}
                className="absolute top-4 right-4 text-gray-400 hover:text-emerald-600 transition-colors"
              >
                {savedJobs.has(job.id) ? (
                  <BookmarkCheck className="w-6 h-6 fill-current text-emerald-600" />
                ) : (
                  <Bookmark className="w-6 h-6" />
                )}
              </button>

              <div className="mb-4">
                <h3 className="text-xl font-bold text-gray-800 mb-2 pr-8">{job.title}</h3>
                <p className="text-emerald-600 font-semibold">{job.employer_profiles.company_name}</p>
              </div>

              <div className="space-y-2 mb-4">
                {job.location && (
                  <div className="flex items-center text-gray-600">
                    <MapPin className="w-4 h-4 mr-2" />
                    <span className="text-sm">{job.location}</span>
                  </div>
                )}
                {job.job_type && (
                  <div className="flex items-center text-gray-600">
                    <Briefcase className="w-4 h-4 mr-2" />
                    <span className="text-sm capitalize">{job.job_type.replace('_', ' ')}</span>
                  </div>
                )}
                <div className="flex items-center text-gray-600">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="text-sm">Posted {new Date(job.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              {job.salary_min && job.salary_max && (
                <p className="text-lg font-semibold text-gray-800 mb-4">
                  ETB {job.salary_min.toLocaleString()} - {job.salary_max.toLocaleString()}
                </p>
              )}

              <p className="text-gray-600 text-sm mb-4 line-clamp-3">{job.description}</p>

              {job.skills_required.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {job.skills_required.slice(0, 3).map((skill, index) => (
                    <span key={index} className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                      {skill}
                    </span>
                  ))}
                  {job.skills_required.length > 3 && (
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
                      +{job.skills_required.length - 3} more
                    </span>
                  )}
                </div>
              )}

              <button className="w-full bg-emerald-600 text-white py-2 rounded-lg font-semibold hover:bg-emerald-700 transition-colors">
                Apply Now
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
