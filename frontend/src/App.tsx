import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/layouts/MainLayout'
import { CompareProductsPage } from '@/pages/CompareProductsPage'
import { HomePage } from '@/pages/HomePage'
import { NearbyStoresPage } from '@/pages/NearbyStoresPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProductDetailPage } from '@/pages/ProductDetailPage'
import { SearchResultsPage } from '@/pages/SearchResultsPage'
import { WatchlistPage } from '@/pages/WatchlistPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/stores" element={<NearbyStoresPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/compare" element={<CompareProductsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
