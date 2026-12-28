import {sessionMilliseconds} from "../utils/dates";
import { atom, selector } from "recoil";
import {IBabySitting} from "../interfaces/IBabySitting";
import {IBabysittingFilter} from "../interfaces/IBabysittingFilter";
import {IPriceTimeInterval} from "../interfaces/IPriceTimeInterval";
import {IAuth, defaultAuth} from "../interfaces/IAuth";
import {getPriceFromPriceIntervalsAndDate} from "../utils/price";

const defaultBabysittingFilter:IBabysittingFilter = {
    id:'',
    year: new Date().getFullYear(),
    month: new Date().getMonth()+1
}

const defaultPriceTimeIntervalState:IPriceTimeInterval[]=[];


const defaultBabysitting:IBabySitting[]=[];

const babysittingState = atom({
    key: "babysittingState",
    //default: fetchBabySittingsFromLocalStorage()
    default: defaultBabysitting
});

const priceTimeIntervalState = atom({
    key: "priceTimeIntervalState",
    default:defaultPriceTimeIntervalState
})


const babysittingFilterState = atom({
    key: "babysittingFilterState",
    default: defaultBabysittingFilter
});

// État d'authentification avec gestion des rôles
const authState = atom<IAuth>({
    key: "authState",
    default: defaultAuth
});

const userRoleSelector = selector({
    key: "userRoleSelector",
    get: ({get}) => {
        const auth = get(authState);
        return {
            role: auth.role,
            isAdmin: auth.isAdmin,
            isAuthenticated: auth.email !== "null" && auth.uid !== "null"
        };
    }
});

const filteredBabySittingState = selector({
    key: "filteredBabySittingState",
    get: ({get})=>{
        let listBabySittings:IBabySitting[]  = get(babysittingState);

        const filteredList:IBabysittingFilter = get(babysittingFilterState)
        if (filteredList.year !== 0){
            listBabySittings = listBabySittings.filter((babysitting)=>babysitting.arrivalDate.getFullYear()===filteredList.year);
            if (filteredList.month !== 0){
                listBabySittings = listBabySittings.filter((babysitting)=>babysitting.arrivalDate.getMonth()+1===filteredList.month)
            }
        }
        return [...listBabySittings].sort((babySittingA:any, babySittingB:any)=>babySittingB.arrivalDate-babySittingA.arrivalDate)
    }
});

const babysittingStatsState = selector({
    key:"babysittingStatsState",
    get:({get})=>{
        const priceIntervals = get(priceTimeIntervalState);
        const listBabySittings:IBabySitting[] = get(filteredBabySittingState);
        
        const totalBabySittings:number = listBabySittings.length;
        let totalMilliseconds = 0;
        const sessionsGroupedByUserAndPrice: Record<string, { minutes: number, price: number, person: string }> = {};

        listBabySittings.forEach(session => {
            const price = getPriceFromPriceIntervalsAndDate(
                priceIntervals,
                session.arrivalDate.getTime(),
                session.userId
            ) || 0;
            
            // Key to group by: UserID + Price
            const key = `${session.userId || 'default'}_${price}`;
            
            if (!sessionsGroupedByUserAndPrice[key]) {
                sessionsGroupedByUserAndPrice[key] = { minutes: 0, price, person: session.userEmail || session.userId || "Sans nom" };
            }
            const elapsed = sessionMilliseconds(session.arrivalDate, session.departureDate, session.duration);
            // La facturation historique ignore les secondes de chaque garde.
            sessionsGroupedByUserAndPrice[key].minutes += Math.floor(elapsed / 60_000);
            totalMilliseconds += elapsed;
        });
        
        const totalBabySittingHours = totalMilliseconds / 3_600_000;
        let totalCents = 0;
        const billing = Object.values(sessionsGroupedByUserAndPrice).map(group => {
            const hours = Math.ceil(group.minutes / 60);
            const subtotalCents = hours * Math.round(group.price * 100);
            totalCents += subtotalCents;
            const subtotal = subtotalCents / 100;
            return {person: group.person, hours, price: group.price, subtotal};
        });
        const totalAmount = totalCents / 100;

        return {totalBabySittings, totalBabySittingHours, totalAmount, billing};
    }
})


export {
    babysittingState,
    priceTimeIntervalState,
    babysittingFilterState,
    filteredBabySittingState,
    babysittingStatsState,
    authState,
    userRoleSelector
};
