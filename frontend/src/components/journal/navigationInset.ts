import { createContext, useContext } from 'react';

export const NavigationInsetContext = createContext(0);
export const useNavigationInset = () => useContext(NavigationInsetContext);
