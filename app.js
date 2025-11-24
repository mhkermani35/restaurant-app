import React, { useState, useEffect } from 'react';
import { Star, Plus, Upload, X, LogOut, Calendar, User, Wifi, WifiOff } from 'lucide-react';

const USERS = ['شاهین', 'علیرضا', 'ممد', 'اسی', 'مهدی'];
const CATEGORIES = ['غذای سنتی', 'فست فود'];

// Firebase configuration - باید با کانفیگ خودت جایگزین کنی
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAdCiVREP4HCmnzKdZuqBwV-NODJDToS5w",
  authDomain: "restaurant-app-5283e.firebaseapp.com",
  databaseURL: "https://restaurant-app-5283e-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "restaurant-app-5283e",
  storageBucket: "restaurant-app-5283e.firebasestorage.app",
  messagingSenderId: "760231775458",
  appId: "1:760231775458:web:375bb9b54c30f76f52e2bb"
};

export default function RestaurantRatingApp() {
  const [currentUser, setCurrentUser] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('همه');
  const [sortBy, setSortBy] = useState('name');
  const [isOnline, setIsOnline] = useState(true);
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    initFirebase();
    
    window.addEventListener('online', () => setIsOnline(true));
    window.addEventListener('offline', () => setIsOnline(false));
  }, []);

  const initFirebase = async () => {
    try {
      // بررسی اینکه آیا Firebase قبلا init شده
      if (!window.firebase) {
        console.log('Firebase در حال بارگذاری...');
        return;
      }

      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }

      const db = window.firebase.database();
      
      // گوش دادن به تغییرات لحظه‌ای
      db.ref('restaurants').on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
          setRestaurants(Object.values(data));
        } else {
          setRestaurants([]);
        }
      });

      setFirebaseReady(true);
    } catch (error) {
      console.error('Firebase Error:', error);
      // در صورت خطا، از localStorage استفاده می‌کنیم
      loadFromLocalStorage();
    }
  };

  const loadFromLocalStorage = () => {
    try {
      const stored = localStorage.getItem('restaurants');
      if (stored) {
        setRestaurants(JSON.parse(stored));
      }
    } catch (error) {
      console.log('No local data');
    }
  };

  const saveRestaurants = async (data) => {
    try {
      // ذخیره در Firebase
      if (firebaseReady && window.firebase) {
        const db = window.firebase.database();
        const restaurantsObj = {};
        data.forEach(r => {
          restaurantsObj[r.id] = r;
        });
        await db.ref('restaurants').set(restaurantsObj);
      }
      
      // ذخیره backup در localStorage
      localStorage.setItem('restaurants', JSON.stringify(data));
      setRestaurants(data);
    } catch (error) {
      console.error('Error saving:', error);
      // اگر Firebase کار نکرد، فقط local
      localStorage.setItem('restaurants', JSON.stringify(data));
      setRestaurants(data);
    }
  };

  const addPost = async (post) => {
    const existingRestaurant = restaurants.find(r => r.name === post.restaurantName);
    
    if (existingRestaurant) {
      const updated = restaurants.map(r => 
        r.name === post.restaurantName
          ? {
              ...r,
              images: [...r.images, ...post.images],
              posts: [...r.posts, {
                id: Date.now(),
                user: currentUser,
                dishName: post.dishName,
                score: post.score,
                price: post.price,
                date: new Date().toISOString(),
                images: post.images
              }]
            }
          : r
      );
      await saveRestaurants(updated);
    } else {
      const newRestaurant = {
        id: Date.now(),
        name: post.restaurantName,
        category: post.category,
        images: post.images,
        posts: [{
          id: Date.now(),
          user: currentUser,
          dishName: post.dishName,
          score: post.score,
          price: post.price,
          date: new Date().toISOString(),
          images: post.images
        }]
      };
      await saveRestaurants([...restaurants, newRestaurant]);
    }
    
    setShowAddForm(false);
  };

  const deletePost = async (restaurantId, postId) => {
    if (!confirm('آیا مطمئن هستید که می‌خواهید این پست را حذف کنید؟')) {
      return;
    }

    const updated = restaurants.map(r => {
      if (r.id === restaurantId) {
        const newPosts = r.posts.filter(p => p.id !== postId);
        if (newPosts.length === 0) {
          return null;
        }
        return { ...r, posts: newPosts };
      }
      return r;
    }).filter(r => r !== null);

    await saveRestaurants(updated);
    setSelectedRestaurant(null);
  };

  const getFilteredAndSorted = () => {
    let filtered = categoryFilter === 'همه' 
      ? restaurants 
      : restaurants.filter(r => r.category === categoryFilter);

    return filtered.sort((a, b) => {
      if (sortBy === 'avgScore') {
        return getAvgScore(b) - getAvgScore(a);
      } else if (sortBy === 'avgPrice') {
        return getAvgPrice(a) - getAvgPrice(b);
      }
      return a.name.localeCompare(b.name, 'fa');
    });
  };

  const getAvgScore = (restaurant) => {
    if (!restaurant.posts?.length) return 0;
    const sum = restaurant.posts.reduce((acc, p) => acc + p.score, 0);
    return sum / restaurant.posts.length;
  };

  const getAvgPrice = (restaurant) => {
    if (!restaurant.posts?.length) return 0;
    const sum = restaurant.posts.reduce((acc, p) => acc + p.price, 0);
    return sum / restaurant.posts.length;
  };

  if (!currentUser) {
    return <LoginScreen onLogin={setCurrentUser} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50" dir="rtl">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-orange-600">دفترچه رستوران‌ها</h1>
            {isOnline ? (
              <div className="flex items-center gap-1 text-green-600 text-sm">
                <Wifi size={16} />
                <span>آنلاین</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-red-600 text-sm">
                <WifiOff size={16} />
                <span>آفلاین</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">خوش آمدید، {currentUser}</span>
            <button
              onClick={() => setCurrentUser(null)}
              className="text-red-500 hover:text-red-700"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-orange-500 text-white px-6 py-3 rounded-lg flex items-center gap-2 hover:bg-orange-600 transition"
          >
            <Plus size={20} />
            افزودن پست جدید
          </button>

          <div className="flex gap-3 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-white"
            >
              <option value="همه">همه دسته‌ها</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-white"
            >
              <option value="name">نام</option>
              <option value="avgScore">بالاترین امتیاز</option>
              <option value="avgPrice">کمترین قیمت</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {getFilteredAndSorted().map(restaurant => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              onSelect={setSelectedRestaurant}
              avgScore={getAvgScore(restaurant)}
              avgPrice={getAvgPrice(restaurant)}
            />
          ))}
        </div>

        {restaurants.length === 0 && (
          <div className="text-center py-20 text-gray-500">
            هنوز رستورانی ثبت نشده است. اولین پست را اضافه کنید!
          </div>
        )}
      </main>

      {showAddForm && (
        <AddPostModal
          onClose={() => setShowAddForm(false)}
          onAdd={addPost}
          currentUser={currentUser}
          existingRestaurants={restaurants}
        />
      )}

      {selectedRestaurant && (
        <RestaurantDetailModal
          restaurant={selectedRestaurant}
          onClose={() => setSelectedRestaurant(null)}
          onDeletePost={deletePost}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}

function LoginScreen({ onLogin }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center" dir="rtl">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full">
        <h2 className="text-3xl font-bold text-center mb-8 text-orange-600">
          ورود به دفترچه رستوران‌ها
        </h2>
        <div className="space-y-3">
          {USERS.map(user => (
            <button
              key={user}
              onClick={() => onLogin(user)}
              className="w-full bg-orange-500 text-white py-3 rounded-lg hover:bg-orange-600 transition text-lg"
            >
              {user}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant, onSelect, avgScore, avgPrice }) {
  return (
    <div
      onClick={() => onSelect(restaurant)}
      className="bg-white rounded-xl shadow-lg overflow-hidden cursor-pointer hover:shadow-2xl transition transform hover:-translate-y-1"
    >
      {restaurant.images?.[0] && (
        <img
          src={restaurant.images[0]}
          alt={restaurant.name}
          className="w-full h-48 object-cover"
        />
      )}
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-bold text-gray-800">{restaurant.name}</h3>
          <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-sm">
            {restaurant.category}
          </span>
        </div>
        
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <Star size={16} className="text-yellow-500" fill="currentColor" />
            <span className="font-semibold">{avgScore.toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-green-600 font-semibold">
              {avgPrice > 0 ? avgPrice.toLocaleString('fa-IR') + ' تومان' : 'ثبت نشده'}
            </span>
          </div>
        </div>

        <div className="mt-3 text-sm text-gray-500">
          {restaurant.posts?.length || 0} پست ثبت شده
        </div>
      </div>
    </div>
  );
}

function AddPostModal({ onClose, onAdd, currentUser, existingRestaurants }) {
  const [isNewRestaurant, setIsNewRestaurant] = useState(true);
  const [formData, setFormData] = useState({
    restaurantName: '',
    selectedRestaurant: '',
    category: CATEGORIES[0],
    dishName: '',
    score: 50,
    price: '',
    images: []
  });

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + formData.images.length > 4) {
      alert('حداکثر ۴ عکس می‌توانید آپلود کنید');
      return;
    }

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, event.target.result]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = () => {
    const restaurantName = isNewRestaurant ? formData.restaurantName : formData.selectedRestaurant;
    
    if (!restaurantName || !formData.dishName) {
      alert('لطفا نام رستوران و غذا را وارد کنید');
      return;
    }

    const post = {
      restaurantName,
      category: isNewRestaurant ? formData.category : existingRestaurants.find(r => r.name === formData.selectedRestaurant)?.category,
      dishName: formData.dishName,
      score: parseInt(formData.score),
      price: parseInt(formData.price) || 0,
      images: formData.images
    };

    onAdd(post);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" dir="rtl">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-6 border-b flex justify-between items-center">
          <h3 className="text-2xl font-bold">افزودن پست جدید</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-3">انتخاب رستوران</label>
            <div className="flex gap-4 mb-3">
              <button
                onClick={() => setIsNewRestaurant(false)}
                className={`flex-1 py-2 rounded-lg border-2 transition ${
                  !isNewRestaurant ? 'border-orange-500 bg-orange-50 text-orange-600' : 'border-gray-300'
                }`}
              >
                رستوران موجود
              </button>
              <button
                onClick={() => setIsNewRestaurant(true)}
                className={`flex-1 py-2 rounded-lg border-2 transition ${
                  isNewRestaurant ? 'border-orange-500 bg-orange-50 text-orange-600' : 'border-gray-300'
                }`}
              >
                رستوران جدید
              </button>
            </div>

            {isNewRestaurant ? (
              <>
                <input
                  type="text"
                  value={formData.restaurantName}
                  onChange={(e) => setFormData({...formData, restaurantName: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 mb-3"
                  placeholder="نام رستوران جدید"
                />
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </>
            ) : (
              <select
                value={formData.selectedRestaurant}
                onChange={(e) => setFormData({...formData, selectedRestaurant: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="">یک رستوران انتخاب کنید...</option>
                {existingRestaurants.map(r => (
                  <option key={r.id} value={r.name}>{r.name} ({r.category})</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">نام غذا</label>
            <input
              type="text"
              value={formData.dishName}
              onChange={(e) => setFormData({...formData, dishName: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="مثلا: چلو کباب کوبیده"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              امتیاز: {formData.score} از ۱۰۰
            </label>
            <input
              type="range"
              min="1"
              max="100"
              value={formData.score}
              onChange={(e) => setFormData({...formData, score: e.target.value})}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">قیمت (تومان)</label>
            <input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData({...formData, price: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="مثلا: ۱۵۰۰۰۰"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              عکس‌های منو (حداکثر ۴ عکس)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
              id="image-upload"
            />
            <label
              htmlFor="image-upload"
              className="block w-full px-4 py-3 border-2 border-dashed rounded-lg text-center cursor-pointer hover:bg-gray-50"
            >
              <Upload className="mx-auto mb-2 text-gray-400" />
              <span className="text-gray-600">کلیک کنید برای انتخاب عکس</span>
            </label>

            <div className="grid grid-cols-4 gap-3 mt-3">
              {formData.images.map((img, i) => (
                <div key={i} className="relative">
                  <img src={img} alt="" className="w-full h-24 object-cover rounded" />
                  <button
                    onClick={() => removeImage(i)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            className="w-full bg-orange-500 text-white py-3 rounded-lg font-semibold hover:bg-orange-600 transition"
          >
            ثبت پست
          </button>
        </div>
      </div>
    </div>
  );
}

function RestaurantDetailModal({ restaurant, onClose, onDeletePost, currentUser }) {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fa-IR');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" dir="rtl">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-6 border-b flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-bold">{restaurant.name}</h3>
            <span className="inline-block mt-2 bg-orange-100 text-orange-600 px-4 py-1 rounded-full text-sm">
              {restaurant.category}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="p-6">
          {restaurant.images?.length > 0 && (
            <div className="mb-6">
              <h4 className="text-lg font-bold mb-3">تصاویر منو</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {restaurant.images.map((img, i) => (
                  <img key={i} src={img} alt="" className="w-full h-40 object-cover rounded-lg" />
                ))}
              </div>
            </div>
          )}

          <div className="mb-6">
            <h4 className="text-xl font-bold mb-4">پست‌های ثبت شده ({restaurant.posts?.length || 0})</h4>

            <div className="space-y-4">
              {restaurant.posts?.map((post) => (
                <div key={post.id} className="bg-gray-50 p-5 rounded-lg relative">
                  {post.user === currentUser && (
                    <button
                      onClick={() => onDeletePost(restaurant.id, post.id)}
                      className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-red-600 transition"
                    >
                      حذف
                    </button>
                  )}
                  
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="font-bold text-lg text-gray-800 mb-1">{post.dishName}</div>
                      <div className="flex items-center gap-3 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <User size={14} />
                          <span>{post.user}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar size={14} />
                          <span>{formatDate(post.date)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-1 text-yellow-500 font-bold text-lg mb-1">
                        <Star size={18} fill="currentColor" />
                        <span>{post.score}</span>
                      </div>
                      {post.price > 0 && (
                        <div className="text-sm text-green-600 font-semibold">
                          {post.price.toLocaleString('fa-IR')} تومان
                        </div>
                      )}
                    </div>
                  </div>

                  {post.images?.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 mt-3">
                      {post.images.map((img, j) => (
                        <img key={j} src={img} alt="" className="w-full h-20 object-cover rounded" />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}