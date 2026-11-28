import { useState, useEffect } from 'react';
import { collegeAPI } from '../../api/college';
import api from '../../api/axios';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../hooks/useAuth';
import BackButton from '../../components/common/BackButton';

// ═══ Particles — Background floating dots ═══
function Particles({ count = 15 }) {
  const particles = Array.from({ length: count }, (_, i) => ({
    id: i, left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
    size: Math.random() * 3 + 1, delay: Math.random() * 5, duration: Math.random() * 10 + 10,
  }));
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full bg-white/10"
          style={{ left: p.left, top: p.top, width: p.size, height: p.size, animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite` }} />
      ))}
    </div>
  );
}

// ═══ College Card ═══
function CollegeCard({ college, onClick }) {
  const typeColors = { government: 'from-emerald-600 to-teal-600', private: 'from-amber-600 to-orange-600', deemed: 'from-teal-600 to-cyan-600', autonomous: 'from-zinc-600 to-zinc-700' };
  const color = typeColors[college.type] || 'from-zinc-600 to-zinc-700';
  const minFees = college.courses?.length > 0 ? Math.min(...college.courses.map(c => c.fees)) : 0;
  const maxFees = college.courses?.length > 0 ? Math.max(...college.courses.map(c => c.fees)) : 0;

  return (
    <div onClick={onClick} className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all duration-200 cursor-pointer group">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-extrabold text-zinc-900 text-base mb-1 group-hover:text-emerald-700 transition-colors line-clamp-1">{college.name}</h3>
          <p className="text-xs text-zinc-500 flex items-center gap-1">
            <span>📍</span> {college.city}, {college.state}
          </p>
        </div>
        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold bg-gradient-to-r ${color} text-white shrink-0`}>{college.type}</span>
      </div>

      {/* Rating + Established */}
      <div className="flex items-center gap-3 mb-3">
        {college.rating > 0 && (
          <div className="flex items-center gap-1">
            <span className="text-amber-500 text-sm">★</span>
            <span className="text-sm font-bold text-zinc-900">{college.rating}</span>
          </div>
        )}
        {college.established && <span className="text-[10px] text-zinc-500">Est. {college.established}</span>}
        <span className="text-[10px] text-zinc-500">{college.courses?.length || 0} courses</span>
      </div>

      {/* Description */}
      <p className="text-xs text-zinc-600 line-clamp-2 mb-3">{college.description}</p>

      {/* Fees Range */}
      <div className="flex items-center justify-between p-2.5 bg-zinc-50 rounded-xl border border-zinc-200/80">
        <span className="text-[10px] text-zinc-500 uppercase font-bold">Fees Range</span>
        <span className="text-xs font-bold text-emerald-700">
          {minFees > 0 ? `₹${(minFees / 1000).toFixed(0)}K - ₹${(maxFees / 100000).toFixed(1)}L/year` : 'N/A'}
        </span>
      </div>

      {/* Tags */}
      {college.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {college.tags.slice(0, 3).map(tag => (
            <span key={tag} className="px-2 py-0.5 bg-zinc-100 rounded-md text-[10px] text-zinc-600 border border-zinc-200">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══ College Detail Modal ═══
function CollegeDetailModal({ college, onClose }) {
  if (!college) return null;
  const typeColors = { government: 'from-emerald-600 to-teal-600', private: 'from-amber-600 to-orange-600', deemed: 'from-teal-600 to-cyan-600', autonomous: 'from-zinc-700 to-zinc-800' };
  const color = typeColors[college.type] || 'from-zinc-600 to-zinc-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 backdrop-blur-xs p-4" onClick={onClose}>
      <div className="bg-white border border-zinc-200 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={`relative bg-gradient-to-r ${color} rounded-t-3xl p-6 text-white overflow-hidden`}>
          <Particles count={10} />
          <div className="relative z-10">
            <button onClick={onClose} className="absolute top-0 right-0 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors">✕</button>
            <span className={`inline-block px-3 py-1 rounded-lg text-[10px] font-bold bg-white/20 mb-3`}>{college.type}</span>
            <h2 className="text-2xl font-extrabold mb-1">{college.name}</h2>
            <p className="text-white/90 text-sm">📍 {college.address}</p>
            <div className="flex items-center gap-4 mt-3">
              {college.rating > 0 && <div className="flex items-center gap-1"><span className="text-yellow-300">★</span><span className="font-bold">{college.rating}</span></div>}
              {college.established && <span className="text-sm text-white/80">Est. {college.established}</span>}
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="p-6 border-b border-zinc-100">
          <p className="text-zinc-600 text-sm leading-relaxed">{college.description}</p>
          {college.website && (
            <a href={college.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 mt-3 text-emerald-700 font-semibold text-sm hover:text-emerald-800 transition-colors">
              🌐 Visit Website
            </a>
          )}
        </div>

        {/* Courses */}
        <div className="p-6">
          <h3 className="text-lg font-extrabold text-zinc-900 mb-4">Courses &amp; Fees</h3>
          <div className="space-y-3">
            {college.courses?.map((course, i) => (
              <div key={i} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200/80 hover:border-zinc-300 transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h4 className="font-bold text-zinc-900 text-sm">{course.name}</h4>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      <span className="text-[10px] text-zinc-600 bg-white border border-zinc-200 px-2 py-0.5 rounded">{course.type}</span>
                      <span className="text-[10px] text-zinc-600 bg-white border border-zinc-200 px-2 py-0.5 rounded">⏱ {course.duration}</span>
                      {course.stream && <span className="text-[10px] text-zinc-600 bg-white border border-zinc-200 px-2 py-0.5 rounded">{course.stream}</span>}
                    </div>
                    {course.eligibility && <p className="text-[10px] text-zinc-500 mt-1">Eligibility: {course.eligibility}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-emerald-700">{course.feesDisplay || 'N/A'}</p>
                    {course.seats > 0 && <p className="text-[10px] text-zinc-500 mt-0.5">{course.seats} seats</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══ MAIN PAGE ═══
export default function NearbyCollegesPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [colleges, setColleges] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchCity, setSearchCity] = useState('');
  const [searchText, setSearchText] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [userLocation, setUserLocation] = useState(null); // User ki saved location

  // ═══ Mount pe: user ki location fetch karo, phir colleges load karo ═══
  useEffect(() => {
    const init = async () => {
      try {
        // User ki profile se location nikalo
        const profileRes = await api.get('/profile');
        const profile = profileRes.data?.data?.profile;
        const loc = profile?.location;
        if (loc?.city) {
          setUserLocation({ city: loc.city, state: loc.state || '', district: loc.district || '' });
          setSearchCity(loc.city);
          // User ki city ke colleges load karo
          loadColleges(loc.city);
        } else {
          // Location nahi hai to saare colleges dikhao
          loadColleges();
        }
        loadCities();
      } catch (err) {
        // Profile fetch fail ho to saare colleges dikhao
        loadColleges();
        loadCities();
      }
    };
    init();
  }, []);

  // ═══ loadColleges — Colleges fetch karo ═══
  const loadColleges = async (cityFilter) => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (cityFilter) params.city = cityFilter;
      if (selectedType) params.type = selectedType;
      const res = await collegeAPI.getByCity(params);
      setColleges(res.data?.data?.colleges || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  // ═══ loadCities — Cities list karo ═══
  const loadCities = async () => {
    try {
      const res = await collegeAPI.getCities();
      setCities(res.data?.data?.cities || []);
    } catch (err) { console.error(err); }
  };

  // ═══ handleSearch — City ya text se search ═══
  const handleSearch = async () => {
    setLoading(true);
    try {
      if (searchText) {
        const res = await collegeAPI.search(searchText);
        setColleges(res.data?.data?.colleges || []);
      } else {
        loadColleges(searchCity);
      }
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  // ═══ handleCityClick — City pe click ═══
  const handleCityClick = (city) => {
    setSearchCity(city);
    setSearchText('');
    loadColleges(city);
  };

  // ═══ clearLocationFilter — Saare colleges dikhao ═══
  const clearLocationFilter = () => {
    setUserLocation(null);
    setSearchCity('');
    loadColleges();
  };

  // Filtered colleges
  const displayColleges = colleges.filter(c => {
    if (searchText) {
      const q = searchText.toLowerCase();
      return c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q) || c.tags?.some(t => t.toLowerCase().includes(q));
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <BackButton to="/dashboard" label={t('backToDashboard') || 'Back to Dashboard'} />

      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200/80 rounded-3xl p-8 lg:p-10 text-zinc-900 overflow-hidden shadow-xs">
        <div className="relative z-10 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-4 border border-emerald-200">🏛️</div>
          <h1 className="text-3xl lg:text-4xl font-extrabold mb-3 tracking-tight text-zinc-900">Nearby Colleges</h1>
          <p className="text-zinc-600 text-base max-w-xl mx-auto">
            Discover <span className="text-emerald-700 font-bold">government and private colleges</span> near you — courses, fees, and details.
          </p>
          {/* User ki location dikhaao */}
          {userLocation && (
            <div className="mt-4 inline-flex items-center gap-2 bg-white rounded-xl px-4 py-2 border border-emerald-200 shadow-xs">
              <span className="text-sm">📍</span>
              <span className="text-sm font-bold text-zinc-800">Showing colleges near {userLocation.city}{userLocation.district ? `, ${userLocation.district}` : ''}, {userLocation.state}</span>
              <button onClick={clearLocationFilter} className="ml-2 text-emerald-700 hover:text-emerald-800 text-xs font-semibold underline">Show All</button>
            </div>
          )}
        </div>
      </div>

      {/* Search + Filters */}
      <div className="bg-white rounded-3xl border border-zinc-200 p-6 shadow-xs">
        {/* Search Bar */}
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">🔍</span>
            <input type="text" value={searchText} onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search colleges, courses, cities..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:bg-white focus:outline-none focus:border-emerald-500 transition-colors" />
          </div>
          <button onClick={handleSearch} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-all shadow-xs">
            Search
          </button>
        </div>

        {/* Type Filter */}
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => { setSelectedType(''); loadColleges(searchCity); }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${!selectedType ? 'bg-emerald-600 text-white shadow-xs' : 'bg-zinc-50 text-zinc-600 border border-zinc-200 hover:bg-zinc-100'}`}>
            All
          </button>
          {['government', 'private', 'deemed', 'autonomous'].map(type => (
            <button key={type} onClick={() => { setSelectedType(type); loadColleges(searchCity); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${selectedType === type ? 'bg-emerald-600 text-white shadow-xs' : 'bg-zinc-50 text-zinc-600 border border-zinc-200 hover:bg-zinc-100'}`}>
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Cities Quick Access */}
      <div className="bg-white rounded-3xl border border-zinc-200 p-6 shadow-xs">
        <h3 className="text-sm font-extrabold text-zinc-900 mb-3">Quick Access — Cities</h3>
        <div className="flex gap-2 flex-wrap">
          {cities.map(city => (
            <button key={city} onClick={() => handleCityClick(city)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${searchCity === city ? 'bg-emerald-600 text-white shadow-xs' : 'bg-zinc-50 text-zinc-600 border border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900'}`}>
              📍 {city}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold text-zinc-900">
            {searchCity ? `Colleges in ${searchCity}` : searchText ? 'Search Results' : 'All Colleges'}
            {userLocation && searchCity === userLocation.city && <span className="text-sm text-emerald-700 ml-2">(Near You)</span>}
            <span className="text-sm text-zinc-500 ml-2">({displayColleges.length})</span>
          </h3>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="bg-white rounded-2xl border border-zinc-200 p-5 animate-pulse shadow-xs">
                <div className="h-5 bg-zinc-100 rounded w-3/4 mb-3" />
                <div className="h-3 bg-zinc-100 rounded w-1/2 mb-2" />
                <div className="h-3 bg-zinc-100 rounded w-full mb-4" />
                <div className="h-10 bg-zinc-100 rounded" />
              </div>
            ))}
          </div>
        ) : displayColleges.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayColleges.map(college => (
              <CollegeCard key={college._id} college={college} onClick={() => setSelectedCollege(college)} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-zinc-200">
            <div className="text-6xl mb-4">🏛️</div>
            <p className="text-zinc-700 font-semibold text-lg">No colleges found</p>
            <p className="text-zinc-500 text-sm mt-1">Try a different city or search term</p>
          </div>
        )}
      </div>

      {/* College Detail Modal */}
      {selectedCollege && <CollegeDetailModal college={selectedCollege} onClose={() => setSelectedCollege(null)} />}

      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.3; } 50% { transform: translateY(-20px) rotate(180deg); opacity: 0.6; } }
      `}</style>
    </div>
  );
}