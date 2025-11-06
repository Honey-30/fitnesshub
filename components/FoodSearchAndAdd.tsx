import React, { useState, useMemo } from 'react';
import { foodDatabase } from '../data/foodDatabase';
import { FoodItem } from '../types';
import { Search, PlusCircle, Scale, History } from 'lucide-react';

interface FoodSearchAndAddProps {
  onAddFood: (food: FoodItem, grams: number) => void;
  recentFoods: FoodItem[];
}

const FoodSearchAndAdd: React.FC<FoodSearchAndAddProps> = ({ onAddFood, recentFoods }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState(100);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const lowerCaseSearchTerm = searchTerm.trim().toLowerCase();
    return foodDatabase
      .map(food => {
          const lowerCaseFoodName = food.name.toLowerCase();
          let score = 0;
          if (lowerCaseFoodName.startsWith(lowerCaseSearchTerm)) {
              score = 100;
          } else if (lowerCaseFoodName.includes(lowerCaseSearchTerm)) {
              score = 50;
          }
          
          const highlightedName = food.name.replace(
              new RegExp(`(${searchTerm.trim()})`, 'gi'),
              '<strong class="font-bold text-blue-600">$1</strong>'
          );

          return { ...food, score, highlightedName };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [searchTerm]);

  const handleSelectFood = (food: FoodItem) => {
    setSelectedFood(food);
    setSearchTerm(''); 
    setGrams(100);
  };
  
  const handleAddClick = () => {
    if (selectedFood && grams > 0) {
      onAddFood(selectedFood, grams);
      setSelectedFood(null); 
      setGrams(100);
    }
  };

  return (
    <div className="glass-card p-6 rounded-2xl space-y-4 h-full">
      <h3 className="text-xl font-bold font-spartan text-slate-900">Add Food</h3>
      
      {/* Recents Section */}
      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-slate-500 flex items-center gap-2"><History size={16}/> Recents</h4>
        <div className="flex flex-wrap gap-2">
          {recentFoods.length > 0 ? recentFoods.map(food => (
            <button 
              key={food.id} 
              onClick={() => handleSelectFood(food)}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs py-1 px-3 rounded-full transition-colors"
            >
              {food.name}
            </button>
          )) : <p className="text-xs text-slate-400">Your recently added foods will appear here.</p>}
        </div>
      </div>
      
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="Search for a food..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white border border-slate-300 rounded-md p-3 pl-10 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
        />
        {searchResults.length > 0 && (
          <ul className="absolute z-10 w-full bg-white border border-slate-300 rounded-md mt-1 max-h-60 overflow-y-auto shadow-lg">
            {searchResults.map(food => (
              <li
                key={food.id}
                onClick={() => handleSelectFood(food)}
                className="p-3 hover:bg-slate-100 cursor-pointer text-slate-800"
                dangerouslySetInnerHTML={{ __html: food.highlightedName }}
              >
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Add Food Section */}
      {selectedFood && (
        <div className="bg-slate-100/50 p-4 rounded-md space-y-3 animate-pop-in">
          <p className="font-bold text-slate-800">{selectedFood.name}</p>
          <div className="text-xs text-slate-500 flex flex-wrap justify-between gap-x-2">
            <span>{selectedFood.calories} kcal</span>
            <span>P: {selectedFood.protein}g</span>
            <span>C: {selectedFood.carbs}g</span>
            <span>F: {selectedFood.fat}g</span>
          </div>
          <div className="flex items-center gap-4 pt-2">
            <div className="relative flex-grow">
               <Scale className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
               <input
                type="number"
                value={grams}
                onChange={(e) => setGrams(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-md p-2 pl-10 text-slate-800 text-center"
                min="1"
              />
               <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">grams</span>
            </div>
            <button onClick={handleAddClick} className="bg-blue-600 hover:bg-blue-700 text-white font-bold p-2 rounded-md transition duration-300">
                <PlusCircle size={24} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FoodSearchAndAdd;