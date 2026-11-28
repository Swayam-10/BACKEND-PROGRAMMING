import { useState } from 'react';

function ProductCard({ name, price }) {
    const [cartCount, setCartCount] = useState(0);

    return (
        <div>
            <h2>{name}</h2>
            <p>Price: ₹{price}</p>

            <button onClick={() => setCartCount(cartCount + 1)}>
                Add to Cart ({cartCount})
            </button>
        </div>
    );
}

export default function App() {
    return (
        <ProductCard
            name="Notebook"
            price={80}
        />
    );
}
